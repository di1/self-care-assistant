import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { User, Interaction, InteractionContext, AgentResponse, Suggestion, CrisisProtocol } from '../types';

export class BedrockAgentService {
  private client: BedrockRuntimeClient;
  private modelId: string;

  constructor() {
    this.client = new BedrockRuntimeClient({
      region: process.env.AWS_REGION || 'us-east-1',
    });
    this.modelId = 'anthropic.claude-3-5-sonnet-20241022-v2:0';
  }

  async processUserInteraction(
    user: User,
    message: string,
    context: InteractionContext
  ): Promise<AgentResponse> {
    try {
      const systemPrompt = this.buildSystemPrompt(user, context);
      const userPrompt = this.buildUserPrompt(message, context);

      const response = await this.invokeModel(systemPrompt, userPrompt);
      const agentResponse = this.parseAgentResponse(response);

      // Check for crisis indicators
      if (this.detectCrisisIndicators(message, agentResponse)) {
        agentResponse.escalationRequired = true;
        agentResponse.suggestions = [
          ...agentResponse.suggestions || [],
          {
            type: 'professional_help',
            content: 'I notice you might be struggling. Would you like me to connect you with professional support resources?',
            actionable: true,
            priority: 1,
          },
        ];
      }

      return agentResponse;
    } catch (error) {
      console.error('Error processing user interaction:', error);
      return this.getErrorResponse();
    }
  }

  async generateAdaptiveReminder(
    user: User,
    routineId: string,
    context: InteractionContext
  ): Promise<string> {
    try {
      const systemPrompt = `You are an ADHD-specialized assistant creating personalized routine reminders.

User Profile:
- Primary ADHD challenges: ${user.adhdProfile.primaryChallenges.join(', ')}
- Successful strategies: ${user.adhdProfile.successfulStrategies.join(', ')}
- Reminder preference: ${user.preferences.reminderFrequency}

Context:
- Current mood: ${context.currentMood || 'unknown'}/5
- Current energy: ${context.currentEnergy || 'unknown'}/5
- Time of day: ${context.timeOfDay}

Create a personalized, encouraging reminder that:
1. Uses positive, non-judgmental language
2. Acknowledges their current state
3. Offers flexibility and alternatives
4. Includes motivation relevant to their ADHD challenges
5. Keeps it brief but supportive`;

      const userPrompt = `Create a reminder for routine: ${routineId}`;

      const response = await this.invokeModel(systemPrompt, userPrompt);
      return this.extractReminderText(response);
    } catch (error) {
      console.error('Error generating adaptive reminder:', error);
      return this.getDefaultReminder(routineId);
    }
  }

  async assessRoutineAdjustmentNeeds(
    user: User,
    recentInteractions: Interaction[]
  ): Promise<Suggestion[]> {
    try {
      const systemPrompt = `You are an ADHD-specialized assistant analyzing routine patterns and suggesting improvements.

User Profile:
- ADHD challenges: ${user.adhdProfile.primaryChallenges.join(', ')}
- Energy patterns: ${JSON.stringify(user.adhdProfile.energyPatterns)}
- Trigger factors: ${user.adhdProfile.triggerFactors.join(', ')}

Analyze the recent interaction patterns and suggest routine adjustments that could help improve success rates.
Focus on:
1. Timing adjustments based on energy patterns
2. Task breakdown for executive dysfunction
3. Flexibility for routine disruption
4. Motivational adjustments
5. Crisis prevention strategies

Return suggestions as JSON array with type, content, actionable, and priority fields.`;

      const interactionSummary = this.summarizeInteractions(recentInteractions);
      const userPrompt = `Recent interaction patterns: ${interactionSummary}`;

      const response = await this.invokeModel(systemPrompt, userPrompt);
      return this.parseSuggestions(response);
    } catch (error) {
      console.error('Error assessing routine adjustments:', error);
      return [];
    }
  }

  private async invokeModel(systemPrompt: string, userPrompt: string): Promise<string> {
    const payload = {
      anthropic_version: 'bedrock-2023-05-31',
      max_tokens: 1000,
      temperature: 0.7,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: userPrompt,
        },
      ],
    };

    const command = new InvokeModelCommand({
      modelId: this.modelId,
      body: JSON.stringify(payload),
      contentType: 'application/json',
      accept: 'application/json',
    });

    const response = await this.client.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    return responseBody.content[0].text;
  }

  private buildSystemPrompt(user: User, context: InteractionContext): string {
    return `You are a compassionate, ADHD-specialized AI assistant helping with self-care routines.

USER PROFILE:
- Name: ${user.name}
- Primary ADHD challenges: ${user.adhdProfile.primaryChallenges.join(', ')}
- Successful strategies: ${user.adhdProfile.successfulStrategies.join(', ')}
- Trigger factors: ${user.adhdProfile.triggerFactors.join(', ')}
- Preferred communication: ${user.preferences.reminderFrequency}

CURRENT CONTEXT:
- Mood level: ${context.currentMood || 'unknown'}/5 (1=very low, 5=very high)
- Energy level: ${context.currentEnergy || 'unknown'}/5 (1=exhausted, 5=highly energetic)
- Time: ${context.timeOfDay}
- Day type: ${context.isWeekend ? 'Weekend' : 'Weekday'}

COMMUNICATION STYLE:
- Use warm, non-judgmental language
- Acknowledge their feelings and current state
- Offer concrete, actionable suggestions
- Break down overwhelming tasks
- Celebrate small wins
- Be flexible and understanding about routine disruptions
- Use person-first language (person with ADHD, not "ADHDer")

CRISIS AWARENESS:
Watch for signs of crisis (suicidal ideation, severe depression, panic attacks) and recommend professional help when needed.

Respond with empathy, practical advice, and adaptive solutions. Always maintain hope and focus on progress, not perfection.`;
  }

  private buildUserPrompt(message: string, context: InteractionContext): string {
    return `User message: "${message}"

Additional context:
- Recent routines: ${context.recentRoutines?.join(', ') || 'none'}
- Location: ${context.location || 'unknown'}

Please provide a helpful, personalized response that addresses their message while considering their ADHD profile and current context.`;
  }

  private parseAgentResponse(response: string): AgentResponse {
    try {
      // Try to parse as JSON first (if the model returns structured data)
      const parsed = JSON.parse(response);
      return parsed;
    } catch {
      // If not JSON, treat as plain text message
      return {
        message: response.trim(),
        suggestions: this.extractSuggestions(response),
        escalationRequired: false,
      };
    }
  }

  private extractSuggestions(text: string): Suggestion[] {
    const suggestions: Suggestion[] = [];

    // Look for action items or suggestions in the text
    const actionPatterns = [
      /try (.*?)(?:\.|$)/gi,
      /consider (.*?)(?:\.|$)/gi,
      /you could (.*?)(?:\.|$)/gi,
      /maybe (.*?)(?:\.|$)/gi,
    ];

    actionPatterns.forEach(pattern => {
      const matches = text.matchAll(pattern);
      for (const match of matches) {
        if (match[1] && match[1].length > 10) {
          suggestions.push({
            type: 'task_modification',
            content: match[1].trim(),
            actionable: true,
            priority: 2,
          });
        }
      }
    });

    return suggestions.slice(0, 3); // Limit to 3 suggestions
  }

  private detectCrisisIndicators(message: string, response: AgentResponse): boolean {
    const crisisKeywords = [
      'kill myself', 'suicide', 'end it all', 'can\'t go on',
      'want to die', 'hurt myself', 'no point', 'give up',
      'panic attack', 'can\'t breathe', 'overwhelming',
      'everything is falling apart', 'complete failure'
    ];

    const messageLC = message.toLowerCase();
    return crisisKeywords.some(keyword => messageLC.includes(keyword));
  }

  private extractReminderText(response: string): string {
    // Extract the actual reminder text from the response
    const lines = response.split('\n').filter(line => line.trim());
    return lines[0] || response;
  }

  private getDefaultReminder(routineId: string): string {
    return `Hi! Just a gentle reminder about your ${routineId} routine. Take it one step at a time - you've got this! 💪`;
  }

  private summarizeInteractions(interactions: Interaction[]): string {
    const summary = {
      totalInteractions: interactions.length,
      completedRoutines: interactions.filter(i => i.type === 'task_completion').length,
      skippedRoutines: interactions.filter(i => i.type === 'routine_skip').length,
      helpRequests: interactions.filter(i => i.type === 'help_request').length,
      avgMood: this.calculateAverageMood(interactions),
      avgEnergy: this.calculateAverageEnergy(interactions),
    };

    return JSON.stringify(summary);
  }

  private calculateAverageMood(interactions: Interaction[]): number {
    const moodValues = interactions
      .map(i => i.context.currentMood)
      .filter(m => m !== undefined) as number[];

    return moodValues.length > 0
      ? Math.round((moodValues.reduce((a, b) => a + b, 0) / moodValues.length) * 10) / 10
      : 0;
  }

  private calculateAverageEnergy(interactions: Interaction[]): number {
    const energyValues = interactions
      .map(i => i.context.currentEnergy)
      .filter(e => e !== undefined) as number[];

    return energyValues.length > 0
      ? Math.round((energyValues.reduce((a, b) => a + b, 0) / energyValues.length) * 10) / 10
      : 0;
  }

  private parseSuggestions(response: string): Suggestion[] {
    try {
      return JSON.parse(response);
    } catch {
      return [];
    }
  }

  private getErrorResponse(): AgentResponse {
    return {
      message: "I'm having trouble processing your request right now. Let's try again in a moment. In the meantime, remember that it's okay to take things one step at a time.",
      suggestions: [
        {
          type: 'routine_adjustment',
          content: 'Take a short break and try again when ready',
          actionable: true,
          priority: 2,
        },
      ],
      escalationRequired: false,
    };
  }
}