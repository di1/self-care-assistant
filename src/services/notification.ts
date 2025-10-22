import { SNSClient, PublishCommand, CreateTopicCommand, SubscribeCommand } from '@aws-sdk/client-sns';
import { DatabaseService } from './database';
import { User, ReminderEvent } from '../types';

export class NotificationService {
  private snsClient: SNSClient;
  private topicArn: string;
  private dbService: DatabaseService;

  constructor() {
    this.snsClient = new SNSClient({
      region: process.env.AWS_REGION || 'us-east-1',
    });
    this.topicArn = process.env.NOTIFICATION_TOPIC || '';
    this.dbService = new DatabaseService();
  }

  async sendRoutineReminder(
    user: User,
    reminderEvent: ReminderEvent,
    message: string
  ): Promise<void> {
    const channels = user.preferences.preferredChannels;

    for (const channel of channels) {
      try {
        switch (channel) {
          case 'push':
            await this.sendPushNotification(user, message, reminderEvent);
            break;
          case 'sms':
            await this.sendSMSNotification(user, message);
            break;
          case 'email':
            await this.sendEmailNotification(user, message, reminderEvent);
            break;
        }
      } catch (error) {
        console.error(`Failed to send ${channel} notification to user ${user.userId}:`, error);
      }
    }
  }

  async sendCrisisAlert(
    user: User,
    message: string,
    emergencyLevel: 1 | 2 | 3 | 4 | 5
  ): Promise<void> {
    // Crisis alerts should go through all channels for maximum reach
    const urgentMessage = `CRISIS ALERT: ${message}`;

    try {
      // Send immediate push notification
      await this.sendPushNotification(user, urgentMessage, {
        userId: user.userId,
        routineId: 'crisis',
        scheduledTime: Date.now(),
        actualTime: Date.now(),
        reminderType: 'crisis_check',
        personalization: {
          tone: 'direct',
          includeProgress: false,
          mentionBenefits: false,
          offerAlternatives: true,
          adaptiveMessage: urgentMessage,
        },
      });

      // For high emergency levels, also send SMS
      if (emergencyLevel >= 3) {
        await this.sendSMSNotification(user, urgentMessage);
      }

      // For maximum emergency levels, notify emergency contacts
      if (emergencyLevel >= 4 && user.emergencyContacts) {
        await this.notifyEmergencyContacts(user, message);
      }

    } catch (error) {
      console.error('Failed to send crisis alert:', error);
      throw error;
    }
  }

  async sendProgressCelebration(
    user: User,
    achievement: string,
    streakDays?: number
  ): Promise<void> {
    let message = `🎉 Congratulations! ${achievement}`;

    if (streakDays) {
      message += ` You're on a ${streakDays}-day streak!`;
    }

    message += ' Your consistency with self-care routines is making a real difference. Keep it up! 💪';

    try {
      await this.sendPushNotification(user, message, {
        userId: user.userId,
        routineId: 'achievement',
        scheduledTime: Date.now(),
        actualTime: Date.now(),
        reminderType: 'motivational',
        personalization: {
          tone: 'encouraging',
          includeProgress: true,
          mentionBenefits: true,
          offerAlternatives: false,
          adaptiveMessage: message,
        },
      });
    } catch (error) {
      console.error('Failed to send progress celebration:', error);
    }
  }

  async sendWeeklyDigest(user: User, stats: {
    completedRoutines: number;
    totalRoutines: number;
    improvementAreas: string[];
    achievements: string[];
  }): Promise<void> {
    const completionRate = Math.round((stats.completedRoutines / stats.totalRoutines) * 100);

    let message = `📊 Weekly Summary:\n`;
    message += `✅ Completed ${stats.completedRoutines}/${stats.totalRoutines} routines (${completionRate}%)\n\n`;

    if (stats.achievements.length > 0) {
      message += `🏆 Achievements:\n${stats.achievements.map(a => `• ${a}`).join('\n')}\n\n`;
    }

    if (stats.improvementAreas.length > 0) {
      message += `💡 Areas for growth:\n${stats.improvementAreas.map(a => `• ${a}`).join('\n')}\n\n`;
    }

    message += `Remember: Progress isn't perfection. Every step forward counts! 🌟`;

    try {
      await this.sendEmailNotification(user, message, {
        userId: user.userId,
        routineId: 'weekly_digest',
        scheduledTime: Date.now(),
        actualTime: Date.now(),
        reminderType: 'standard',
        personalization: {
          tone: 'encouraging',
          includeProgress: true,
          mentionBenefits: true,
          offerAlternatives: false,
          adaptiveMessage: message,
        },
      });
    } catch (error) {
      console.error('Failed to send weekly digest:', error);
    }
  }

  private async sendPushNotification(
    user: User,
    message: string,
    reminderEvent: ReminderEvent
  ): Promise<void> {
    const payload = {
      default: message,
      GCM: JSON.stringify({
        notification: {
          title: this.getPushTitle(reminderEvent.reminderType),
          body: message,
          icon: '/icon-192x192.png',
          badge: '/badge-72x72.png',
        },
        data: {
          type: reminderEvent.reminderType,
          routineId: reminderEvent.routineId,
          userId: user.userId,
          timestamp: reminderEvent.actualTime.toString(),
          url: this.getNotificationUrl(reminderEvent),
        },
        android: {
          priority: reminderEvent.reminderType === 'crisis_check' ? 'high' : 'normal',
          notification: {
            sound: 'default',
            clickAction: 'FLUTTER_NOTIFICATION_CLICK',
          },
        },
      }),
      APNS: JSON.stringify({
        aps: {
          alert: {
            title: this.getPushTitle(reminderEvent.reminderType),
            body: message,
          },
          badge: 1,
          sound: reminderEvent.reminderType === 'crisis_check' ? 'critical.caf' : 'default',
          category: reminderEvent.reminderType,
        },
        customData: {
          type: reminderEvent.reminderType,
          routineId: reminderEvent.routineId,
          userId: user.userId,
          url: this.getNotificationUrl(reminderEvent),
        },
      }),
    };

    const command = new PublishCommand({
      TopicArn: this.topicArn,
      Message: JSON.stringify(payload),
      MessageStructure: 'json',
      MessageAttributes: {
        userId: {
          DataType: 'String',
          StringValue: user.userId,
        },
        notificationType: {
          DataType: 'String',
          StringValue: reminderEvent.reminderType,
        },
        priority: {
          DataType: 'String',
          StringValue: reminderEvent.reminderType === 'crisis_check' ? 'high' : 'normal',
        },
      },
    });

    await this.snsClient.send(command);
  }

  private async sendSMSNotification(user: User, message: string): Promise<void> {
    // SMS implementation would require phone number validation and carrier setup
    // For hackathon purposes, we'll log this action
    console.log(`SMS notification for ${user.userId}: ${message}`);

    // In production, this would use SNS SMS:
    /*
    const command = new PublishCommand({
      PhoneNumber: user.phoneNumber,
      Message: message,
      MessageAttributes: {
        'AWS.SNS.SMS.SMSType': {
          DataType: 'String',
          StringValue: 'Transactional',
        },
      },
    });

    await this.snsClient.send(command);
    */
  }

  private async sendEmailNotification(
    user: User,
    message: string,
    reminderEvent: ReminderEvent
  ): Promise<void> {
    // Email implementation would use AWS SES
    // For hackathon purposes, we'll log this action
    console.log(`Email notification for ${user.email}: ${message}`);

    // In production, this would use SES:
    /*
    const sesClient = new SESClient({ region: process.env.AWS_REGION });

    const emailParams = {
      Source: 'noreply@adhd-selfcare.com',
      Destination: {
        ToAddresses: [user.email],
      },
      Message: {
        Subject: {
          Data: this.getEmailSubject(reminderEvent.reminderType),
          Charset: 'UTF-8',
        },
        Body: {
          Html: {
            Data: this.formatEmailBody(message, reminderEvent),
            Charset: 'UTF-8',
          },
          Text: {
            Data: message,
            Charset: 'UTF-8',
          },
        },
      },
    };

    await sesClient.send(new SendEmailCommand(emailParams));
    */
  }

  private async notifyEmergencyContacts(user: User, message: string): Promise<void> {
    if (!user.emergencyContacts || user.emergencyContacts.length === 0) {
      return;
    }

    const emergencyMessage = `ADHD Self-Care Alert: ${user.name} may need support. They indicated: "${message}". Please check on them when possible.`;

    for (const contact of user.emergencyContacts) {
      try {
        // Send SMS to emergency contact (would use actual SMS service)
        console.log(`Emergency SMS to ${contact.name} (${contact.phone}): ${emergencyMessage}`);

        // Send email if available
        if (contact.email) {
          console.log(`Emergency email to ${contact.email}: ${emergencyMessage}`);
        }
      } catch (error) {
        console.error(`Failed to notify emergency contact ${contact.name}:`, error);
      }
    }
  }

  private getPushTitle(reminderType: string): string {
    const titles = {
      gentle: '🌸 Gentle Reminder',
      standard: '⏰ Routine Check-in',
      urgent: '🔔 Important Reminder',
      motivational: '💪 You\'ve Got This!',
      crisis_check: '🆘 Support Available',
    };

    return titles[reminderType as keyof typeof titles] || '📱 ADHD Assistant';
  }

  private getEmailSubject(reminderType: string): string {
    const subjects = {
      gentle: 'A gentle nudge from your self-care assistant',
      standard: 'Time for your routine check-in',
      urgent: 'Important routine reminder',
      motivational: 'Celebrating your progress!',
      crisis_check: 'Support resources available',
      weekly_digest: 'Your weekly self-care summary',
    };

    return subjects[reminderType as keyof typeof subjects] || 'ADHD Self-Care Assistant';
  }

  private getNotificationUrl(reminderEvent: ReminderEvent): string {
    switch (reminderEvent.reminderType) {
      case 'crisis_check':
        return '/chat?crisis=true';
      case 'motivational':
        return '/progress';
      default:
        return `/routines?routine=${reminderEvent.routineId}`;
    }
  }

  private formatEmailBody(message: string, reminderEvent: ReminderEvent): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: 'Inter', Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 12px 12px 0 0; }
          .content { background: white; padding: 30px; border: 1px solid #e2e8f0; }
          .footer { background: #f8fafc; padding: 20px; border-radius: 0 0 12px 12px; text-align: center; font-size: 14px; color: #64748b; }
          .button { background: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🌟 ADHD Self-Care Assistant</h1>
          </div>
          <div class="content">
            <p>${message.replace(/\n/g, '<br>')}</p>
            <a href="https://your-app-url.com${this.getNotificationUrl(reminderEvent)}" class="button">
              Open App
            </a>
          </div>
          <div class="footer">
            <p>You're receiving this because you signed up for ADHD self-care reminders.</p>
            <p><a href="https://your-app-url.com/settings">Update preferences</a> | <a href="https://your-app-url.com/unsubscribe">Unsubscribe</a></p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  // Subscription management
  async subscribeToNotifications(
    user: User,
    endpoint: string,
    protocol: 'email' | 'sms' | 'application'
  ): Promise<void> {
    try {
      const command = new SubscribeCommand({
        TopicArn: this.topicArn,
        Protocol: protocol,
        Endpoint: endpoint,
        Attributes: {
          'FilterPolicy': JSON.stringify({
            userId: [user.userId],
          }),
        },
      });

      await this.snsClient.send(command);
    } catch (error) {
      console.error('Failed to subscribe to notifications:', error);
      throw error;
    }
  }

  // Test notification function
  async sendTestNotification(user: User): Promise<void> {
    const testMessage = 'This is a test notification from your ADHD Self-Care Assistant. If you receive this, notifications are working correctly! 🎉';

    await this.sendPushNotification(user, testMessage, {
      userId: user.userId,
      routineId: 'test',
      scheduledTime: Date.now(),
      actualTime: Date.now(),
      reminderType: 'standard',
      personalization: {
        tone: 'encouraging',
        includeProgress: false,
        mentionBenefits: false,
        offerAlternatives: false,
        adaptiveMessage: testMessage,
      },
    });
  }
}