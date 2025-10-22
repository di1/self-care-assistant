import { DatabaseService } from './database';
import { NotificationService } from './notification';
import { BedrockAgentService } from './bedrock-agent';
import { User, Interaction, CrisisProtocol, EscalationLevel, ProfessionalResource } from '../types';

export interface CrisisAssessment {
  level: 1 | 2 | 3 | 4 | 5; // 1 = mild concern, 5 = immediate emergency
  indicators: string[];
  triggerWords: string[];
  confidence: number; // 0-1
  immediateActions: string[];
  followUpRequired: boolean;
  emergencyServicesRecommended: boolean;
}

export interface CrisisResponse {
  assessment: CrisisAssessment;
  immediateMessage: string;
  resources: ProfessionalResource[];
  followUpScheduled?: {
    type: 'agent_check' | 'professional_contact' | 'emergency_contact';
    timeMinutes: number;
  };
  escalationTriggered: boolean;
}

export interface SafetyPlan {
  userId: string;
  warningSignsPersonal: string[];
  copingStrategies: string[];
  socialSupports: Array<{
    name: string;
    relationship: string;
    phone: string;
    role: 'emotional_support' | 'practical_help' | 'crisis_contact';
  }>;
  professionalContacts: ProfessionalResource[];
  environmentalSafety: string[];
  emergencyNumbers: string[];
  personalReminders: string[];
  createdAt: number;
  updatedAt: number;
}

export class CrisisInterventionService {
  private dbService: DatabaseService;
  private notificationService: NotificationService;
  private bedrockAgent: BedrockAgentService;

  // Crisis keywords and phrases organized by severity
  private readonly crisisIndicators = {
    level5: [ // Immediate emergency
      'kill myself', 'end my life', 'suicide', 'want to die',
      'going to hurt myself', 'can\'t go on', 'better off dead',
      'end it all', 'nobody would miss me'
    ],
    level4: [ // Severe crisis
      'hurt myself', 'self harm', 'cutting', 'overdose',
      'can\'t take it anymore', 'no way out', 'hopeless',
      'worthless', 'burden on everyone'
    ],
    level3: [ // Moderate crisis
      'overwhelmed', 'panic attack', 'can\'t breathe', 'falling apart',
      'complete failure', 'everything is wrong', 'can\'t cope',
      'losing control', 'breakdown'
    ],
    level2: [ // Mild crisis/high distress
      'anxious', 'depressed', 'stressed', 'exhausted',
      'frustrated', 'angry', 'sad', 'worried'
    ],
    level1: [ // General concern
      'struggling', 'difficult day', 'hard time', 'tired',
      'unmotivated', 'stuck', 'confused'
    ]
  };

  private readonly immediateResources: ProfessionalResource[] = [
    {
      type: 'crisis_hotline',
      name: '988 Suicide & Crisis Lifeline',
      phone: '988',
      website: 'https://988lifeline.org',
      availability: '24/7',
      specialization: ['suicide_prevention', 'crisis_support'],
    },
    {
      type: 'crisis_hotline',
      name: 'Crisis Text Line',
      phone: 'Text HOME to 741741',
      website: 'https://www.crisistextline.org',
      availability: '24/7',
      specialization: ['text_support', 'crisis_counseling'],
    },
    {
      type: 'emergency_services',
      name: 'Emergency Services',
      phone: '911',
      availability: '24/7',
      specialization: ['immediate_emergency'],
    },
  ];

  constructor() {
    this.dbService = new DatabaseService();
    this.notificationService = new NotificationService();
    this.bedrockAgent = new BedrockAgentService();
  }

  async assessCrisisLevel(message: string, user: User, context?: any): Promise<CrisisAssessment> {
    const messageLC = message.toLowerCase();
    const indicators: string[] = [];
    const triggerWords: string[] = [];
    let maxLevel = 1;

    // Check against crisis indicators
    for (const [levelKey, keywords] of Object.entries(this.crisisIndicators)) {
      const level = parseInt(levelKey.replace('level', ''));

      for (const keyword of keywords) {
        if (messageLC.includes(keyword)) {
          indicators.push(keyword);
          triggerWords.push(keyword);
          maxLevel = Math.max(maxLevel, level);
        }
      }
    }

    // Additional contextual assessment
    const contextFactors = this.assessContextualFactors(message, user, context);
    maxLevel = Math.max(maxLevel, contextFactors.suggestedLevel);
    indicators.push(...contextFactors.indicators);

    // Use AI for nuanced assessment
    const aiAssessment = await this.getAIAssessment(message, user, indicators);

    const finalLevel = Math.max(maxLevel, aiAssessment.suggestedLevel) as 1 | 2 | 3 | 4 | 5;
    const confidence = this.calculateConfidence(indicators.length, aiAssessment.confidence);

    const immediateActions = this.getImmediateActions(finalLevel);
    const followUpRequired = finalLevel >= 2;
    const emergencyServicesRecommended = finalLevel >= 4;

    return {
      level: finalLevel,
      indicators,
      triggerWords,
      confidence,
      immediateActions,
      followUpRequired,
      emergencyServicesRecommended,
    };
  }

  async respondToCrisis(
    user: User,
    message: string,
    assessment: CrisisAssessment,
    context?: any
  ): Promise<CrisisResponse> {
    // Get appropriate resources for the crisis level
    const resources = this.getRelevantResources(assessment.level, user);

    // Generate personalized immediate response
    const immediateMessage = await this.generateCrisisResponse(user, assessment, message);

    // Schedule follow-up based on crisis level
    const followUpScheduled = this.scheduleFollowUp(assessment.level);

    // Trigger escalation if necessary
    const escalationTriggered = await this.triggerEscalation(user, assessment);

    // Record the crisis interaction
    await this.recordCrisisInteraction(user, message, assessment, context);

    // Send immediate notifications if warranted
    if (assessment.level >= 3) {
      await this.notificationService.sendCrisisAlert(user, immediateMessage, assessment.level);
    }

    return {
      assessment,
      immediateMessage,
      resources,
      followUpScheduled,
      escalationTriggered,
    };
  }

  async createSafetyPlan(user: User, planData: Omit<SafetyPlan, 'userId' | 'createdAt' | 'updatedAt'>): Promise<SafetyPlan> {
    const safetyPlan: SafetyPlan = {
      userId: user.userId,
      ...planData,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    // Store safety plan (would be in a dedicated table in production)
    await this.dbService.recordInteraction({
      userId: user.userId,
      timestamp: Date.now(),
      type: 'general_chat',
      content: {
        message: 'Safety plan created',
        metadata: {
          type: 'safety_plan',
          safetyPlan,
        },
      },
      context: {
        timeOfDay: new Date().toLocaleTimeString(),
        dayOfWeek: new Date().getDay(),
        isWeekend: [0, 6].includes(new Date().getDay()),
      },
    });

    return safetyPlan;
  }

  async getSafetyPlan(userId: string): Promise<SafetyPlan | null> {
    const interactions = await this.dbService.getUserInteractions(userId, 100);

    const safetyPlanInteraction = interactions.find(i =>
      i.content.metadata?.type === 'safety_plan'
    );

    return safetyPlanInteraction?.content.metadata?.safetyPlan || null;
  }

  async scheduleWellnessCheck(
    userId: string,
    timeMinutes: number,
    checkType: 'gentle' | 'standard' | 'urgent'
  ): Promise<void> {
    // This would integrate with the scheduling service
    // For now, record the intent
    await this.dbService.recordInteraction({
      userId,
      timestamp: Date.now(),
      type: 'general_chat',
      content: {
        message: `Wellness check scheduled in ${timeMinutes} minutes`,
        metadata: {
          type: 'wellness_check_scheduled',
          checkType,
          scheduledFor: Date.now() + (timeMinutes * 60 * 1000),
        },
      },
      context: {
        timeOfDay: new Date().toLocaleTimeString(),
        dayOfWeek: new Date().getDay(),
        isWeekend: [0, 6].includes(new Date().getDay()),
      },
    });
  }

  async performWellnessCheck(userId: string): Promise<{
    checkMessage: string;
    suggestedActions: string[];
    escalationNeeded: boolean;
  }> {
    const user = await this.dbService.getUser(userId);
    if (!user) {
      throw new Error('User not found for wellness check');
    }

    const recentInteractions = await this.dbService.getUserInteractions(userId, 10);
    const wellnessMessage = await this.generateWellnessCheckMessage(user, recentInteractions);

    return {
      checkMessage: wellnessMessage,
      suggestedActions: [
        'Share how you\'re feeling right now',
        'Try a grounding exercise (5-4-3-2-1 technique)',
        'Reach out to a trusted friend or family member',
        'Consider professional support if needed',
      ],
      escalationNeeded: false, // Would be determined based on response
    };
  }

  private assessContextualFactors(message: string, user: User, context?: any): {
    suggestedLevel: number;
    indicators: string[];
  } {
    const indicators: string[] = [];
    let suggestedLevel = 1;

    // Check time of day (late night messages might be concerning)
    const hour = new Date().getHours();
    if (hour >= 1 && hour <= 5) {
      indicators.push('late_night_distress');
      suggestedLevel = Math.max(suggestedLevel, 2);
    }

    // Check for patterns in recent interactions
    if (context?.recentCrisisCount && context.recentCrisisCount >= 2) {
      indicators.push('repeated_crisis_indicators');
      suggestedLevel = Math.max(suggestedLevel, 3);
    }

    // Check message characteristics
    if (message.length < 10 && this.hasUrgentTone(message)) {
      indicators.push('urgent_short_message');
      suggestedLevel = Math.max(suggestedLevel, 2);
    }

    // Check ADHD-specific factors
    if (user.adhdProfile.primaryChallenges.includes('rejection_sensitivity') &&
        message.toLowerCase().includes('rejected')) {
      indicators.push('rejection_sensitivity_trigger');
      suggestedLevel = Math.max(suggestedLevel, 2);
    }

    return { suggestedLevel, indicators };
  }

  private async getAIAssessment(message: string, user: User, indicators: string[]): Promise<{
    suggestedLevel: number;
    confidence: number;
  }> {
    try {
      // Use Bedrock to assess crisis level with context
      const prompt = `Assess the crisis level of this message from a person with ADHD.

Message: "${message}"

Known indicators: ${indicators.join(', ')}

User context:
- ADHD challenges: ${user.adhdProfile.primaryChallenges.join(', ')}
- Trigger factors: ${user.adhdProfile.triggerFactors.join(', ')}

Rate crisis level 1-5:
1 = General concern/mild distress
2 = Moderate distress/support needed
3 = High distress/immediate support needed
4 = Severe crisis/professional intervention needed
5 = Immediate emergency/emergency services needed

Return only: level,confidence (e.g., "3,0.8")`;

      const response = await this.bedrockAgent.processUserInteraction(
        user,
        prompt,
        {
          timeOfDay: new Date().toLocaleTimeString(),
          dayOfWeek: new Date().getDay(),
          isWeekend: [0, 6].includes(new Date().getDay()),
        }
      );

      // Parse AI response
      const match = response.message.match(/(\d+),(\d*\.?\d+)/);
      if (match) {
        return {
          suggestedLevel: parseInt(match[1]),
          confidence: parseFloat(match[2]),
        };
      }
    } catch (error) {
      console.error('Error in AI crisis assessment:', error);
    }

    // Fallback assessment
    return {
      suggestedLevel: indicators.length >= 3 ? 3 : indicators.length >= 1 ? 2 : 1,
      confidence: 0.5,
    };
  }

  private calculateConfidence(indicatorCount: number, aiConfidence: number): number {
    const indicatorConfidence = Math.min(indicatorCount * 0.2, 1);
    const combinedConfidence = (indicatorConfidence + aiConfidence) / 2;
    return Math.round(combinedConfidence * 100) / 100;
  }

  private getImmediateActions(level: number): string[] {
    const actions = {
      1: [
        'Take a deep breath',
        'Try a brief grounding exercise',
        'Consider reaching out to a friend',
      ],
      2: [
        'Practice deep breathing or meditation',
        'Contact a trusted friend or family member',
        'Consider professional support resources',
        'Use coping strategies from your toolkit',
      ],
      3: [
        'Reach out to someone immediately - friend, family, or professional',
        'Use crisis coping skills',
        'Consider calling a crisis hotline',
        'Stay in a safe environment',
      ],
      4: [
        'Contact a mental health professional immediately',
        'Call a crisis hotline',
        'Reach out to emergency contacts',
        'Consider going to an emergency room',
        'Stay with someone trusted',
      ],
      5: [
        'Call 911 or emergency services immediately',
        'Contact crisis hotline (988)',
        'Go to nearest emergency room',
        'Stay with someone until help arrives',
        'Remove any means of self-harm',
      ],
    };

    return actions[level as keyof typeof actions] || actions[1];
  }

  private getRelevantResources(level: number, user: User): ProfessionalResource[] {
    let resources = [...this.immediateResources];

    // Add user's professional contacts if available
    if (user.emergencyContacts) {
      const professionalContacts = user.emergencyContacts
        .filter(contact => contact.relationship.includes('therapist') || contact.relationship.includes('doctor'))
        .map(contact => ({
          type: 'therapist' as const,
          name: contact.name,
          phone: contact.phone,
          availability: 'Contact for appointment',
          specialization: ['adhd_support'],
        }));

      resources.push(...professionalContacts);
    }

    // Filter by crisis level
    if (level <= 2) {
      resources = resources.filter(r => r.type !== 'emergency_services');
    }

    return resources.slice(0, 5); // Limit to most relevant
  }

  private async generateCrisisResponse(
    user: User,
    assessment: CrisisAssessment,
    originalMessage: string
  ): Promise<string> {
    const levelResponses = {
      1: "I hear that you're going through a difficult time right now. That takes courage to share. Remember that having tough days is part of the human experience, especially with ADHD.",
      2: "I can see you're feeling overwhelmed right now, and I want you to know that what you're experiencing is valid. You don't have to go through this alone.",
      3: "I'm really concerned about how you're feeling right now. Your safety and wellbeing matter so much. Let's focus on getting you some immediate support.",
      4: "I'm very worried about you right now. What you're going through sounds incredibly difficult, and I want to help connect you with people who can provide the support you need.",
      5: "I'm extremely concerned for your safety right now. Your life has value and meaning, and there are people who want to help you through this crisis.",
    };

    let response = levelResponses[assessment.level];

    // Add personalized elements
    if (user.adhdProfile.primaryChallenges.includes('rejection_sensitivity')) {
      response += " Please know that reaching out shows incredible strength, not weakness.";
    }

    if (assessment.level >= 3) {
      response += " I'm going to share some immediate resources that can help.";
    }

    if (assessment.level >= 4) {
      response += " Please consider calling one of these crisis resources right now - they have trained professionals who understand what you're going through.";
    }

    return response;
  }

  private scheduleFollowUp(level: number): {
    type: 'agent_check' | 'professional_contact' | 'emergency_contact';
    timeMinutes: number;
  } | undefined {
    const followUpSchedule = {
      1: undefined,
      2: { type: 'agent_check' as const, timeMinutes: 120 }, // 2 hours
      3: { type: 'agent_check' as const, timeMinutes: 60 },  // 1 hour
      4: { type: 'professional_contact' as const, timeMinutes: 30 }, // 30 minutes
      5: { type: 'emergency_contact' as const, timeMinutes: 15 }, // 15 minutes
    };

    return followUpSchedule[level as keyof typeof followUpSchedule];
  }

  private async triggerEscalation(user: User, assessment: CrisisAssessment): Promise<boolean> {
    if (assessment.level >= 4) {
      // High-level crisis - notify emergency contacts
      if (user.emergencyContacts && user.emergencyContacts.length > 0) {
        // This would trigger immediate notifications
        console.log(`CRISIS ESCALATION: User ${user.userId} requires immediate attention`);
        return true;
      }
    }

    return false;
  }

  private async recordCrisisInteraction(
    user: User,
    message: string,
    assessment: CrisisAssessment,
    context?: any
  ): Promise<void> {
    await this.dbService.recordInteraction({
      userId: user.userId,
      timestamp: Date.now(),
      type: 'crisis_indication',
      content: {
        message,
        metadata: {
          crisisAssessment: assessment,
          escalationTriggered: assessment.level >= 4,
          resourcesProvided: true,
        },
      },
      context: {
        currentMood: context?.mood || 1,
        currentEnergy: context?.energy || 1,
        timeOfDay: new Date().toLocaleTimeString(),
        dayOfWeek: new Date().getDay(),
        isWeekend: [0, 6].includes(new Date().getDay()),
      },
    });
  }

  private hasUrgentTone(message: string): boolean {
    const urgentIndicators = ['!', 'help', 'now', 'immediately', 'urgent', 'emergency'];
    return urgentIndicators.some(indicator => message.toLowerCase().includes(indicator));
  }

  private async generateWellnessCheckMessage(user: User, recentInteractions: Interaction[]): Promise<string> {
    const baseMessage = `Hi ${user.name}, I wanted to check in on you. How are you feeling right now?`;

    // Customize based on recent patterns
    const recentCrisis = recentInteractions.some(i => i.type === 'crisis_indication');
    if (recentCrisis) {
      return `${baseMessage} I've been thinking about our recent conversation and wanted to see how you're doing today.`;
    }

    return `${baseMessage} Remember, I'm here to support you with your self-care routines and anything else you need.`;
  }
}