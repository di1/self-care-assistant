import { EventBridgeEvent } from 'aws-lambda';
import { DatabaseService } from '../services/database';
import { BedrockAgentService } from '../services/bedrock-agent';
import { AdaptiveSchedulerService } from '../services/adaptive-scheduler';
import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';
import { User, Routine, ReminderEvent, InteractionContext } from '../types';

const dbService = new DatabaseService();
const bedrockAgent = new BedrockAgentService();
const scheduler = new AdaptiveSchedulerService();
const snsClient = new SNSClient({ region: process.env.AWS_REGION || 'us-east-1' });

export const handler = async (event: EventBridgeEvent<string, any>): Promise<void> => {
  try {
    console.log('Reminder service triggered at:', new Date().toISOString());

    // Get all active routines
    const activeRoutines = await dbService.getActiveRoutinesForReminders();
    console.log(`Found ${activeRoutines.length} active routines`);

    const currentTime = new Date();
    const remindersSent: string[] = [];

    // Group routines by user for batch processing
    const routinesByUser = groupRoutinesByUser(activeRoutines);

    for (const [userId, userRoutines] of Object.entries(routinesByUser)) {
      try {
        await processUserReminders(userId, userRoutines, currentTime, remindersSent);
      } catch (error) {
        console.error(`Error processing reminders for user ${userId}:`, error);
        // Continue with other users even if one fails
      }
    }

    console.log(`Reminder processing complete. Sent ${remindersSent.length} reminders.`);

  } catch (error) {
    console.error('Error in reminder handler:', error);
    throw error;
  }
};

async function processUserReminders(
  userId: string,
  routines: Routine[],
  currentTime: Date,
  remindersSent: string[]
): Promise<void> {
  // Get user profile
  const user = await dbService.getUser(userId);
  if (!user) {
    console.log(`User ${userId} not found, skipping reminders`);
    return;
  }

  // Get recent interactions for context
  const recentInteractions = await dbService.getUserInteractions(userId, 20);

  // Build interaction context
  const context: InteractionContext = {
    currentMood: getRecentMood(recentInteractions),
    currentEnergy: getRecentEnergy(recentInteractions),
    recentRoutines: getRecentRoutineIds(recentInteractions),
    timeOfDay: currentTime.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
    dayOfWeek: currentTime.getDay(),
    isWeekend: [0, 6].includes(currentTime.getDay()),
    location: 'unknown',
  };

  console.log(`Processing reminders for user ${userId} with ${routines.length} routines`);

  for (const routine of routines) {
    try {
      // Check if we should send a reminder for this routine
      const reminderDecision = await scheduler.shouldSendReminder(user, routine, currentTime);

      if (!reminderDecision.shouldSend) {
        console.log(`Skipping reminder for routine ${routine.routineId}: ${reminderDecision.reason}`);
        continue;
      }

      // Generate personalized reminder
      const reminderMessage = await bedrockAgent.generateAdaptiveReminder(
        user,
        routine.routineId,
        context
      );

      // Create reminder event
      const reminderEvent: ReminderEvent = {
        userId,
        routineId: routine.routineId,
        scheduledTime: await getScheduledTime(user, routine, currentTime),
        actualTime: currentTime.getTime(),
        reminderType: determineReminderType(context, recentInteractions),
        personalization: {
          tone: determineReminderTone(user, context),
          includeProgress: shouldIncludeProgress(recentInteractions),
          mentionBenefits: shouldMentionBenefits(routine.category),
          offerAlternatives: shouldOfferAlternatives(context),
          adaptiveMessage: reminderMessage,
        },
      };

      // Send the reminder
      await sendReminder(user, routine, reminderEvent);
      remindersSent.push(`${userId}:${routine.routineId}`);

      // Record the reminder interaction
      await dbService.recordInteraction({
        userId,
        timestamp: currentTime.getTime(),
        type: 'routine_check_in',
        content: {
          message: reminderMessage,
          metadata: {
            routineId: routine.routineId,
            reminderType: reminderEvent.reminderType,
            automated: true,
          },
        },
        context,
      });

      console.log(`Sent reminder for routine ${routine.routineId} to user ${userId}`);

    } catch (error) {
      console.error(`Error processing reminder for routine ${routine.routineId}:`, error);
      // Continue with other routines even if one fails
    }
  }
}

async function sendReminder(
  user: User,
  routine: Routine,
  reminderEvent: ReminderEvent
): Promise<void> {
  const message = formatReminderMessage(user, routine, reminderEvent);

  // Send via preferred channels
  for (const channel of user.preferences.preferredChannels) {
    try {
      switch (channel) {
        case 'push':
          await sendPushNotification(user, message);
          break;
        case 'sms':
          await sendSMSNotification(user, message);
          break;
        case 'email':
          await sendEmailNotification(user, message);
          break;
      }
    } catch (error) {
      console.error(`Error sending ${channel} notification to user ${user.userId}:`, error);
      // Try other channels even if one fails
    }
  }
}

async function sendPushNotification(user: User, message: string): Promise<void> {
  const snsMessage = {
    default: message,
    GCM: JSON.stringify({
      data: {
        title: 'ADHD Self-Care Reminder',
        body: message,
        type: 'routine_reminder',
        userId: user.userId,
      },
    }),
    APNS: JSON.stringify({
      aps: {
        alert: {
          title: 'ADHD Self-Care Reminder',
          body: message,
        },
        badge: 1,
        sound: 'default',
      },
      customData: {
        type: 'routine_reminder',
        userId: user.userId,
      },
    }),
  };

  const command = new PublishCommand({
    TopicArn: process.env.NOTIFICATION_TOPIC,
    Message: JSON.stringify(snsMessage),
    MessageStructure: 'json',
    MessageAttributes: {
      userId: {
        DataType: 'String',
        StringValue: user.userId,
      },
      notificationType: {
        DataType: 'String',
        StringValue: 'routine_reminder',
      },
    },
  });

  await snsClient.send(command);
}

async function sendSMSNotification(user: User, message: string): Promise<void> {
  // This would require phone number in user profile
  // For now, just log that we would send SMS
  console.log(`Would send SMS to user ${user.userId}: ${message}`);
}

async function sendEmailNotification(user: User, message: string): Promise<void> {
  // This would require email integration (SES)
  // For now, just log that we would send email
  console.log(`Would send email to ${user.email}: ${message}`);
}

function formatReminderMessage(
  user: User,
  routine: Routine,
  reminderEvent: ReminderEvent
): string {
  const { personalization } = reminderEvent;
  let message = personalization.adaptiveMessage;

  // Add personalization elements
  if (personalization.includeProgress) {
    message += '\n\nYou\'re making great progress with your self-care routines! 🌟';
  }

  if (personalization.mentionBenefits) {
    const benefits = getRoutineBenefits(routine.category);
    message += `\n\nRemember: ${benefits}`;
  }

  if (personalization.offerAlternatives) {
    message += '\n\nFeeling overwhelmed? Try just one small step, or let me know how I can help adjust this routine.';
  }

  return message;
}

function getRoutineBenefits(category: string): string {
  const benefits = {
    morning: 'Starting your day with structure helps with executive function',
    evening: 'Evening routines improve sleep and next-day preparation',
    hygiene: 'Self-care routines boost confidence and mental health',
    nutrition: 'Regular meals stabilize mood and energy for ADHD brains',
    exercise: 'Movement is natural ADHD medication - it improves focus and mood',
    medication: 'Consistent timing maximizes the benefits of your treatment',
    mental_health: 'Mental health check-ins prevent overwhelm and burnout',
    work_preparation: 'Preparation reduces morning stress and decision fatigue',
    wind_down: 'Wind-down routines signal your brain it\'s time to rest',
  };

  return benefits[category as keyof typeof benefits] || 'This routine supports your overall well-being';
}

function groupRoutinesByUser(routines: Routine[]): Record<string, Routine[]> {
  return routines.reduce((acc, routine) => {
    if (!acc[routine.userId]) {
      acc[routine.userId] = [];
    }
    acc[routine.userId].push(routine);
    return acc;
  }, {} as Record<string, Routine[]>);
}

function getRecentMood(interactions: any[]): number | undefined {
  const moodInteraction = interactions.find(i =>
    i.type === 'mood_assessment' || i.context?.currentMood
  );
  return moodInteraction?.context?.currentMood;
}

function getRecentEnergy(interactions: any[]): number | undefined {
  const energyInteraction = interactions.find(i =>
    i.type === 'energy_assessment' || i.context?.currentEnergy
  );
  return energyInteraction?.context?.currentEnergy;
}

function getRecentRoutineIds(interactions: any[]): string[] {
  return interactions
    .filter(i => i.content?.metadata?.routineId)
    .map(i => i.content.metadata.routineId)
    .slice(0, 5); // Last 5 routines
}

async function getScheduledTime(
  user: User,
  routine: Routine,
  currentTime: Date
): Promise<number> {
  // This would calculate the originally scheduled time
  // For now, return current time
  return currentTime.getTime();
}

function determineReminderType(
  context: InteractionContext,
  recentInteractions: any[]
): 'gentle' | 'standard' | 'urgent' | 'motivational' | 'crisis_check' {
  // Check for crisis indicators
  const crisisKeywords = ['crisis', 'overwhelmed', 'can\'t cope', 'panic'];
  const hasRecentCrisis = recentInteractions.some(i =>
    crisisKeywords.some(keyword =>
      i.content.message.toLowerCase().includes(keyword)
    )
  );

  if (hasRecentCrisis) {
    return 'crisis_check';
  }

  // Base on mood and energy
  if (context.currentMood && context.currentMood <= 2) {
    return 'gentle';
  }

  if (context.currentEnergy && context.currentEnergy <= 2) {
    return 'gentle';
  }

  // Check for recent skips
  const recentSkips = recentInteractions.filter(i => i.type === 'routine_skip').length;
  if (recentSkips >= 3) {
    return 'motivational';
  }

  return 'standard';
}

function determineReminderTone(
  user: User,
  context: InteractionContext
): 'encouraging' | 'neutral' | 'playful' | 'direct' {
  // Base on user preferences and current state
  if (context.currentMood && context.currentMood <= 2) {
    return 'encouraging';
  }

  if (user.adhdProfile.primaryChallenges.includes('rejection_sensitivity')) {
    return 'encouraging';
  }

  // Default to encouraging for ADHD users
  return 'encouraging';
}

function shouldIncludeProgress(recentInteractions: any[]): boolean {
  // Include progress if user has completed tasks recently
  const recentCompletions = recentInteractions.filter(i =>
    i.type === 'task_completion'
  ).length;

  return recentCompletions > 0;
}

function shouldMentionBenefits(category: string): boolean {
  // Some categories benefit from benefit reminders
  return ['exercise', 'nutrition', 'mental_health'].includes(category);
}

function shouldOfferAlternatives(context: InteractionContext): boolean {
  // Offer alternatives if mood/energy is low
  return (context.currentMood && context.currentMood <= 3) ||
         (context.currentEnergy && context.currentEnergy <= 3);
}