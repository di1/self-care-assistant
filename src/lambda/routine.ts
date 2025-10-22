import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { DatabaseService } from '../services/database';
import { RoutineManagerService } from '../services/routine-manager';
import { BedrockAgentService } from '../services/bedrock-agent';
import { Routine, User } from '../types';
import { v4 as uuidv4 } from 'uuid';

const dbService = new DatabaseService();
const routineManager = new RoutineManagerService();
const bedrockAgent = new BedrockAgentService();

export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    const headers = {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    };

    if (event.httpMethod === 'OPTIONS') {
      return {
        statusCode: 200,
        headers,
        body: '',
      };
    }

    const { httpMethod, pathParameters } = event;
    const userId = pathParameters?.userId;

    switch (httpMethod) {
      case 'GET':
        return await handleGetRoutines(userId, headers);

      case 'POST':
        return await handleCreateRoutine(event, headers);

      case 'PUT':
        return await handleUpdateRoutine(event, headers);

      case 'DELETE':
        return await handleDeleteRoutine(event, headers);

      default:
        return {
          statusCode: 405,
          headers,
          body: JSON.stringify({ error: 'Method not allowed' }),
        };
    }

  } catch (error) {
    console.error('Error in routine handler:', error);

    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({
        error: 'Internal server error',
        message: 'Unable to process routine request',
      }),
    };
  }
};

async function handleGetRoutines(
  userId: string | undefined,
  headers: any
): Promise<APIGatewayProxyResult> {
  if (!userId) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'User ID is required' }),
    };
  }

  try {
    const routines = await routineManager.getUserRoutines(userId);
    const user = await dbService.getUser(userId);

    if (user) {
      // Get routine improvement suggestions
      const recentInteractions = await dbService.getUserInteractions(userId, 30);
      const suggestions = await Promise.all(
        routines.map(async (routine) => {
          const improvements = await routineManager.suggestRoutineImprovements(
            routine,
            user,
            recentInteractions.filter(i => i.content.metadata?.routineId === routine.routineId)
          );
          return {
            routineId: routine.routineId,
            suggestions: improvements,
          };
        })
      );

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          routines,
          suggestions,
          userProfile: {
            primaryChallenges: user.adhdProfile.primaryChallenges,
            energyPatterns: user.adhdProfile.energyPatterns,
          },
        }),
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ routines }),
    };

  } catch (error) {
    console.error('Error getting routines:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to retrieve routines' }),
    };
  }
}

async function handleCreateRoutine(
  event: APIGatewayProxyEvent,
  headers: any
): Promise<APIGatewayProxyResult> {
  try {
    const body = JSON.parse(event.body || '{}');
    const { userId, name, description, category, tasks, schedule, adaptiveSettings } = body;

    if (!userId || !name || !category || !tasks || !schedule) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: 'Missing required fields: userId, name, category, tasks, schedule',
        }),
      };
    }

    // Validate and optimize the routine based on ADHD best practices
    const optimizedRoutine = await optimizeRoutineForADHD(body);

    const routine = await routineManager.createRoutine(userId, optimizedRoutine);

    // Get the user to provide personalized suggestions
    const user = await dbService.getUser(userId);
    let personalizedSuggestions: string[] = [];

    if (user) {
      personalizedSuggestions = await routineManager.suggestRoutineImprovements(
        routine,
        user,
        []
      );
    }

    return {
      statusCode: 201,
      headers,
      body: JSON.stringify({
        routine,
        suggestions: personalizedSuggestions,
        message: 'Routine created successfully with ADHD-friendly optimizations',
      }),
    };

  } catch (error) {
    console.error('Error creating routine:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to create routine' }),
    };
  }
}

async function handleUpdateRoutine(
  event: APIGatewayProxyEvent,
  headers: any
): Promise<APIGatewayProxyResult> {
  try {
    const body = JSON.parse(event.body || '{}');
    const { userId, routineId, updates } = body;

    if (!userId || !routineId || !updates) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: 'Missing required fields: userId, routineId, updates',
        }),
      };
    }

    // Apply ADHD-friendly optimizations to updates
    const optimizedUpdates = await optimizeRoutineUpdates(updates);

    await routineManager.updateRoutine(userId, routineId, optimizedUpdates);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        message: 'Routine updated successfully',
        optimizations: Object.keys(optimizedUpdates).filter(key =>
          key !== updates[key as keyof typeof updates]
        ),
      }),
    };

  } catch (error) {
    console.error('Error updating routine:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to update routine' }),
    };
  }
}

async function handleDeleteRoutine(
  event: APIGatewayProxyEvent,
  headers: any
): Promise<APIGatewayProxyResult> {
  try {
    const body = JSON.parse(event.body || '{}');
    const { userId, routineId } = body;

    if (!userId || !routineId) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: 'Missing required fields: userId, routineId',
        }),
      };
    }

    // Instead of hard delete, mark as inactive for data retention
    await routineManager.updateRoutine(userId, routineId, {
      isActive: false,
      updatedAt: Date.now(),
    });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        message: 'Routine deactivated successfully',
      }),
    };

  } catch (error) {
    console.error('Error deleting routine:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to delete routine' }),
    };
  }
}

async function optimizeRoutineForADHD(routineData: any): Promise<any> {
  const optimizations: any = { ...routineData };

  // Ensure adaptive settings are ADHD-friendly
  if (!optimizations.adaptiveSettings) {
    optimizations.adaptiveSettings = {
      learnFromSkips: true,
      adjustForMood: true,
      adjustForEnergy: true,
      breakDownWhenOverwhelmed: true,
      allowFlexibleOrdering: true,
      maxRescheduleAttempts: 3,
    };
  }

  // Optimize task structure
  optimizations.tasks = optimizations.tasks.map((task: any, index: number) => ({
    ...task,
    taskId: task.taskId || uuidv4(),
    // Add buffer time for ADHD time estimation challenges
    estimatedDuration: Math.ceil(task.estimatedDuration * 1.2),
    // Ensure proper priority setting
    priority: task.priority || (index < 2 ? 1 : 2),
    // Add adaptive instructions for common ADHD challenges
    adaptiveInstructions: task.adaptiveInstructions || getDefaultAdaptiveInstructions(task.name),
  }));

  // Optimize schedule for ADHD
  if (optimizations.schedule.type === 'fixed') {
    // Suggest flexible windows instead of rigid times
    optimizations.schedule = {
      ...optimizations.schedule,
      type: 'flexible',
      flexibleWindow: {
        start: optimizations.schedule.fixedTime,
        end: addMinutesToTime(optimizations.schedule.fixedTime, 60),
      },
    };
  }

  return optimizations;
}

async function optimizeRoutineUpdates(updates: any): Promise<any> {
  const optimizedUpdates = { ...updates };

  // If updating tasks, apply ADHD optimizations
  if (updates.tasks) {
    optimizedUpdates.tasks = updates.tasks.map((task: any) => ({
      ...task,
      estimatedDuration: Math.ceil(task.estimatedDuration * 1.2), // Add buffer time
      adaptiveInstructions: task.adaptiveInstructions || getDefaultAdaptiveInstructions(task.name),
    }));
  }

  // If updating schedule, ensure flexibility
  if (updates.schedule && updates.schedule.type === 'fixed') {
    optimizedUpdates.schedule = {
      ...updates.schedule,
      type: 'flexible',
      flexibleWindow: {
        start: updates.schedule.fixedTime,
        end: addMinutesToTime(updates.schedule.fixedTime, 30),
      },
    };
  }

  return optimizedUpdates;
}

function getDefaultAdaptiveInstructions(taskName: string): string {
  const instructions = {
    'shower': 'Remember: Just getting in the shower is progress. You can make it quick if needed.',
    'exercise': 'Even 5 minutes counts! Focus on movement, not perfection.',
    'medication': 'Set a timer and take it with water. You\'ve got this routine down.',
    'breakfast': 'Something simple is better than nothing. Nutrition over perfection.',
    'work prep': 'Lay out what you need the night before to reduce morning decisions.',
    default: 'Take it one step at a time. Progress over perfection.',
  };

  const key = Object.keys(instructions).find(k =>
    taskName.toLowerCase().includes(k)
  ) || 'default';

  return instructions[key as keyof typeof instructions];
}

function addMinutesToTime(timeString: string, minutes: number): string {
  const [hours, mins] = timeString.split(':').map(Number);
  const date = new Date();
  date.setHours(hours, mins + minutes, 0, 0);

  return date.toTimeString().slice(0, 5);
}