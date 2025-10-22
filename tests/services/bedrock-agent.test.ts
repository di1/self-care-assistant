import { BedrockAgentService } from '../../src/services/bedrock-agent';
import { User, InteractionContext } from '../../src/types';

// Mock the AWS SDK
jest.mock('@aws-sdk/client-bedrock-runtime', () => ({
  BedrockRuntimeClient: jest.fn().mockImplementation(() => ({
    send: jest.fn(),
  })),
  InvokeModelCommand: jest.fn(),
}));

describe('BedrockAgentService', () => {
  let service: BedrockAgentService;
  let mockUser: User;
  let mockContext: InteractionContext;

  beforeEach(() => {
    service = new BedrockAgentService();
    mockUser = (global as any).mockUser;
    mockContext = {
      currentMood: 3,
      currentEnergy: 4,
      timeOfDay: '09:00',
      dayOfWeek: 1,
      isWeekend: false,
    };
  });

  describe('processUserInteraction', () => {
    it('should process a basic user message', async () => {
      // Mock the Bedrock response
      const mockBedrockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{
            text: 'I understand you\'re having trouble with your morning routine. Let\'s break it down into smaller steps.'
          }]
        }))
      };

      const mockSend = jest.fn().mockResolvedValue(mockBedrockResponse);
      (service as any).client = { send: mockSend };

      const response = await service.processUserInteraction(
        mockUser,
        'I\'m struggling with my morning routine',
        mockContext
      );

      expect(response).toHaveProperty('message');
      expect(response.message).toContain('morning routine');
      expect(response.escalationRequired).toBe(false);
    });

    it('should detect crisis indicators', async () => {
      const mockBedrockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{
            text: 'I\'m very concerned about what you\'ve shared. Let me connect you with some support resources.'
          }]
        }))
      };

      const mockSend = jest.fn().mockResolvedValue(mockBedrockResponse);
      (service as any).client = { send: mockSend };

      const response = await service.processUserInteraction(
        mockUser,
        'I can\'t take this anymore, I want to give up',
        mockContext
      );

      expect(response.escalationRequired).toBe(true);
      expect(response.suggestions).toContainEqual(
        expect.objectContaining({
          type: 'professional_help',
          priority: 1
        })
      );
    });

    it('should handle API errors gracefully', async () => {
      const mockSend = jest.fn().mockRejectedValue(new Error('API Error'));
      (service as any).client = { send: mockSend };

      const response = await service.processUserInteraction(
        mockUser,
        'How are you today?',
        mockContext
      );

      expect(response).toHaveProperty('message');
      expect(response.message).toContain('having trouble processing');
      expect(response.escalationRequired).toBe(false);
    });
  });

  describe('generateAdaptiveReminder', () => {
    it('should generate personalized reminders', async () => {
      const mockBedrockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{
            text: 'Hi! Time for your morning routine. Since you\'re feeling energetic today, this is a great time to tackle those tasks!'
          }]
        }))
      };

      const mockSend = jest.fn().mockResolvedValue(mockBedrockResponse);
      (service as any).client = { send: mockSend };

      const reminder = await service.generateAdaptiveReminder(
        mockUser,
        'morning-routine',
        mockContext
      );

      expect(reminder).toContain('morning routine');
      expect(reminder).toBeTruthy();
    });

    it('should handle errors and return default reminder', async () => {
      const mockSend = jest.fn().mockRejectedValue(new Error('API Error'));
      (service as any).client = { send: mockSend };

      const reminder = await service.generateAdaptiveReminder(
        mockUser,
        'test-routine',
        mockContext
      );

      expect(reminder).toContain('test-routine');
      expect(reminder).toContain('gentle reminder');
    });
  });

  describe('assessRoutineAdjustmentNeeds', () => {
    it('should analyze interactions and suggest improvements', async () => {
      const mockInteractions = [
        {
          userId: mockUser.userId,
          timestamp: Date.now(),
          type: 'routine_skip' as const,
          content: { message: 'Skipped morning routine - too tired' },
          context: mockContext,
        },
      ];

      const mockBedrockResponse = {
        body: new TextEncoder().encode(JSON.stringify({
          content: [{
            text: '[{"type": "routine_adjustment", "content": "Consider moving your routine 30 minutes later", "actionable": true, "priority": 2}]'
          }]
        }))
      };

      const mockSend = jest.fn().mockResolvedValue(mockBedrockResponse);
      (service as any).client = { send: mockSend };

      const suggestions = await service.assessRoutineAdjustmentNeeds(
        mockUser,
        mockInteractions
      );

      expect(suggestions).toBeInstanceOf(Array);
      // Should handle parsing errors gracefully
    });
  });

  describe('crisis detection', () => {
    it('should detect various crisis keywords', () => {
      const service = new BedrockAgentService();

      const crisisMessages = [
        'I want to kill myself',
        'I can\'t go on anymore',
        'Nobody would miss me',
        'I\'m having a panic attack',
        'Everything is falling apart'
      ];

      crisisMessages.forEach(message => {
        const detected = (service as any).detectCrisisIndicators(message, { message: 'test' });
        expect(detected).toBe(true);
      });
    });

    it('should not trigger false positives', () => {
      const service = new BedrockAgentService();

      const normalMessages = [
        'I had a good day today',
        'Can you help me with my routine?',
        'I\'m feeling better now',
        'Thanks for the reminder'
      ];

      normalMessages.forEach(message => {
        const detected = (service as any).detectCrisisIndicators(message, { message: 'test' });
        expect(detected).toBe(false);
      });
    });
  });
});