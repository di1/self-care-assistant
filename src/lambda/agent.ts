import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { BedrockAgentService } from '../services/bedrock-agent';
import { DatabaseService } from '../services/database';
import { RoutineManagerService } from '../services/routine-manager';
import { Interaction, InteractionContext, User } from '../types';
import { v4 as uuidv4 } from 'uuid';

const bedrockAgent = new BedrockAgentService();
const dbService = new DatabaseService();
const routineManager = new RoutineManagerService();

export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    const headers = {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key',
      'Access-Control-Allow-Methods': 'POST,OPTIONS',
    };

    if (event.httpMethod === 'OPTIONS') {
      return {
        statusCode: 200,
        headers,
        body: '',
      };
    }

    if (event.httpMethod !== 'POST') {
      return {
        statusCode: 405,
        headers,
        body: JSON.stringify({ error: 'Method not allowed' }),
      };
    }

    const body = JSON.parse(event.body || '{}');
    const { userId, message, context } = body;

    if (!userId || !message) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Missing required fields: userId, message' }),
      };
    }

    // Get user profile
    const user = await dbService.getUser(userId);
    if (!user) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({ error: 'User not found' }),
      };
    }

    // Build interaction context
    const interactionContext: InteractionContext = {
      currentMood: context?.mood,
      currentEnergy: context?.energy,
      recentRoutines: context?.recentRoutines || [],
      timeOfDay: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
      dayOfWeek: new Date().getDay(),
      isWeekend: [0, 6].includes(new Date().getDay()),
      location: context?.location || 'unknown',
    };

    // Process the interaction through Bedrock agent
    const agentResponse = await bedrockAgent.processUserInteraction(
      user,
      message,
      interactionContext
    );

    // Record the interaction
    const interaction: Interaction = {
      userId,
      timestamp: Date.now(),
      type: determineInteractionType(message),
      content: {
        message,
        metadata: context,
      },
      context: interactionContext,
      agentResponse,
    };

    await dbService.recordInteraction(interaction);

    // Handle specific action requests
    if (agentResponse.routineAdjustments && agentResponse.routineAdjustments.length > 0) {
      for (const adjustment of agentResponse.routineAdjustments) {
        await handleRoutineAdjustment(userId, adjustment);
      }
    }

    // Return agent response
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        message: agentResponse.message,
        suggestions: agentResponse.suggestions || [],
        routineAdjustments: agentResponse.routineAdjustments || [],
        escalationRequired: agentResponse.escalationRequired || false,
        followUpIn: agentResponse.followUpIn,
        timestamp: Date.now(),
      }),
    };

  } catch (error) {
    console.error('Error processing agent request:', error);

    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({
        error: 'Internal server error',
        message: 'I\'m having trouble processing your request right now. Please try again in a moment.',
      }),
    };
  }
};

function determineInteractionType(message: string): string {
  const messageLC = message.toLowerCase();

  if (messageLC.includes('completed') || messageLC.includes('finished') || messageLC.includes('done')) {
    return 'task_completion';
  }

  if (messageLC.includes('skip') || messageLC.includes('can\'t do') || messageLC.includes('not today')) {
    return 'routine_skip';
  }

  if (messageLC.includes('help') || messageLC.includes('stuck') || messageLC.includes('don\'t know')) {
    return 'help_request';
  }

  if (messageLC.includes('feeling') || messageLC.includes('mood')) {
    return 'mood_assessment';
  }

  if (messageLC.includes('energy') || messageLC.includes('tired') || messageLC.includes('exhausted')) {
    return 'energy_assessment';
  }

  if (messageLC.includes('crisis') || messageLC.includes('emergency') || messageLC.includes('overwhelmed')) {
    return 'crisis_indication';
  }

  if (messageLC.includes('feedback') || messageLC.includes('suggest')) {
    return 'feedback';
  }

  return 'general_chat';
}

async function handleRoutineAdjustment(userId: string, adjustment: any): Promise<void> {
  try {
    switch (adjustment.adjustmentType) {
      case 'reschedule':
        if (adjustment.newSchedule) {
          await routineManager.updateRoutine(userId, adjustment.routineId, {
            schedule: { ...adjustment.newSchedule },
          });
        }
        break;

      case 'simplify':
        if (adjustment.modifiedTasks) {
          await routineManager.updateRoutine(userId, adjustment.routineId, {
            tasks: adjustment.modifiedTasks,
          });
        }
        break;

      case 'break_down':
        if (adjustment.modifiedTasks) {
          await routineManager.updateRoutine(userId, adjustment.routineId, {
            tasks: adjustment.modifiedTasks,
          });
        }
        break;

      case 'skip':
        // Don't modify the routine, just record the skip
        await dbService.recordInteraction({
          userId,
          timestamp: Date.now(),
          type: 'routine_skip',
          content: {
            message: `Routine ${adjustment.routineId} skipped: ${adjustment.reason}`,
            metadata: { routineId: adjustment.routineId, reason: adjustment.reason },
          },
          context: {
            timeOfDay: new Date().toLocaleTimeString(),
            dayOfWeek: new Date().getDay(),
            isWeekend: [0, 6].includes(new Date().getDay()),
          },
        });
        break;
    }
  } catch (error) {
    console.error('Error handling routine adjustment:', error);
  }
}