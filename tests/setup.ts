// Test setup and global mocks
import { jest } from '@jest/globals';

// Mock AWS SDK clients
jest.mock('@aws-sdk/client-bedrock-runtime');
jest.mock('@aws-sdk/client-dynamodb');
jest.mock('@aws-sdk/lib-dynamodb');
jest.mock('@aws-sdk/client-sns');

// Mock environment variables
process.env.AWS_REGION = 'us-east-1';
process.env.USERS_TABLE = 'test-users';
process.env.ROUTINES_TABLE = 'test-routines';
process.env.INTERACTIONS_TABLE = 'test-interactions';
process.env.NOTIFICATION_TOPIC = 'test-topic';

// Global test helpers
global.mockUser = {
  userId: 'test-user-123',
  email: 'test@example.com',
  name: 'Test User',
  createdAt: Date.now(),
  updatedAt: Date.now(),
  preferences: {
    timezone: 'America/New_York',
    reminderFrequency: 'moderate' as const,
    preferredChannels: ['push' as const],
    quietHours: {
      start: '22:00',
      end: '07:00',
    },
    language: 'en',
  },
  adhdProfile: {
    primaryChallenges: ['executive_dysfunction' as const, 'time_blindness' as const],
    energyPatterns: [
      {
        timeOfDay: 'morning' as const,
        energyLevel: 4 as const,
        focusLevel: 4 as const,
      },
    ],
    successfulStrategies: ['breaking tasks down', 'using timers'],
    triggerFactors: ['loud noises', 'interruptions'],
  },
};

global.mockRoutine = {
  routineId: 'test-routine-123',
  userId: 'test-user-123',
  name: 'Morning Routine',
  description: 'Daily morning self-care routine',
  category: 'morning' as const,
  tasks: [
    {
      taskId: 'task-1',
      name: 'Brush teeth',
      estimatedDuration: 3,
      priority: 1 as const,
      isOptional: false,
    },
  ],
  schedule: {
    type: 'fixed' as const,
    fixedTime: '07:00',
    frequency: {
      type: 'daily' as const,
    },
  },
  adaptiveSettings: {
    learnFromSkips: true,
    adjustForMood: true,
    adjustForEnergy: true,
    breakDownWhenOverwhelmed: true,
    allowFlexibleOrdering: true,
    maxRescheduleAttempts: 3,
  },
  createdAt: Date.now(),
  updatedAt: Date.now(),
  isActive: true,
};

// Console error suppression for tests
const originalError = console.error;
beforeAll(() => {
  console.error = (...args: any[]) => {
    if (
      typeof args[0] === 'string' &&
      args[0].includes('Warning: ReactDOM.render is deprecated')
    ) {
      return;
    }
    originalError.call(console, ...args);
  };
});

afterAll(() => {
  console.error = originalError;
});

// Clean up after each test
afterEach(() => {
  jest.clearAllMocks();
});