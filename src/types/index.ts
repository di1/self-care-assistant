export interface User {
  userId: string;
  email: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  preferences: UserPreferences;
  adhdProfile: ADHDProfile;
  emergencyContacts?: EmergencyContact[];
}

export interface UserPreferences {
  timezone: string;
  reminderFrequency: 'gentle' | 'moderate' | 'frequent';
  preferredChannels: ('email' | 'sms' | 'push')[];
  quietHours: {
    start: string; // HH:MM format
    end: string;   // HH:MM format
  };
  language: string;
}

export interface ADHDProfile {
  primaryChallenges: ADHDChallenge[];
  energyPatterns: EnergyPattern[];
  successfulStrategies: string[];
  triggerFactors: string[];
  medicationSchedule?: MedicationSchedule[];
}

export type ADHDChallenge =
  | 'executive_dysfunction'
  | 'time_blindness'
  | 'routine_disruption'
  | 'overwhelm'
  | 'motivation_gaps'
  | 'hyperfocus'
  | 'rejection_sensitivity';

export interface EnergyPattern {
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
  energyLevel: 1 | 2 | 3 | 4 | 5;
  focusLevel: 1 | 2 | 3 | 4 | 5;
  notes?: string;
}

export interface MedicationSchedule {
  name: string;
  dosage: string;
  times: string[]; // HH:MM format
  effectDuration: number; // hours
}

export interface EmergencyContact {
  name: string;
  relationship: string;
  phone: string;
  email?: string;
  isPrimary: boolean;
}

export interface Routine {
  routineId: string;
  userId: string;
  name: string;
  description: string;
  category: RoutineCategory;
  tasks: Task[];
  schedule: Schedule;
  adaptiveSettings: AdaptiveSettings;
  createdAt: number;
  updatedAt: number;
  isActive: boolean;
}

export type RoutineCategory =
  | 'morning'
  | 'evening'
  | 'hygiene'
  | 'nutrition'
  | 'exercise'
  | 'medication'
  | 'mental_health'
  | 'work_preparation'
  | 'wind_down';

export interface Task {
  taskId: string;
  name: string;
  description?: string;
  estimatedDuration: number; // minutes
  priority: 1 | 2 | 3; // 1 = high, 3 = low
  prerequisites?: string[]; // taskIds
  isOptional: boolean;
  adaptiveInstructions?: string;
}

export interface Schedule {
  type: 'fixed' | 'flexible' | 'adaptive';
  fixedTime?: string; // HH:MM format
  flexibleWindow?: {
    start: string;
    end: string;
  };
  frequency: ScheduleFrequency;
  daysOfWeek?: number[]; // 0-6, 0 = Sunday
}

export interface ScheduleFrequency {
  type: 'daily' | 'weekly' | 'custom';
  interval?: number;
  customPattern?: string;
}

export interface AdaptiveSettings {
  learnFromSkips: boolean;
  adjustForMood: boolean;
  adjustForEnergy: boolean;
  breakDownWhenOverwhelmed: boolean;
  allowFlexibleOrdering: boolean;
  maxRescheduleAttempts: number;
}

export interface Interaction {
  userId: string;
  timestamp: number;
  type: InteractionType;
  content: InteractionContent;
  context: InteractionContext;
  agentResponse?: AgentResponse;
}

export type InteractionType =
  | 'routine_check_in'
  | 'mood_assessment'
  | 'energy_assessment'
  | 'task_completion'
  | 'routine_skip'
  | 'help_request'
  | 'crisis_indication'
  | 'general_chat'
  | 'feedback';

export interface InteractionContent {
  message: string;
  metadata?: Record<string, any>;
  attachments?: string[]; // S3 URLs
}

export interface InteractionContext {
  currentMood?: MoodLevel;
  currentEnergy?: EnergyLevel;
  recentRoutines?: string[]; // routineIds
  timeOfDay: string;
  dayOfWeek: number;
  isWeekend: boolean;
  location?: 'home' | 'work' | 'other';
}

export type MoodLevel = 1 | 2 | 3 | 4 | 5; // 1 = very low, 5 = very high
export type EnergyLevel = 1 | 2 | 3 | 4 | 5; // 1 = exhausted, 5 = highly energetic

export interface AgentResponse {
  message: string;
  suggestions?: Suggestion[];
  routineAdjustments?: RoutineAdjustment[];
  escalationRequired?: boolean;
  followUpIn?: number; // minutes
}

export interface Suggestion {
  type: 'task_modification' | 'routine_adjustment' | 'resource_link' | 'professional_help';
  content: string;
  actionable: boolean;
  priority: 1 | 2 | 3;
}

export interface RoutineAdjustment {
  routineId: string;
  adjustmentType: 'reschedule' | 'simplify' | 'skip' | 'break_down';
  newSchedule?: Partial<Schedule>;
  modifiedTasks?: Partial<Task>[];
  reason: string;
}

export interface ReminderEvent {
  userId: string;
  routineId: string;
  scheduledTime: number;
  actualTime: number;
  reminderType: ReminderType;
  personalization: ReminderPersonalization;
}

export type ReminderType = 'gentle' | 'standard' | 'urgent' | 'motivational' | 'crisis_check';

export interface ReminderPersonalization {
  tone: 'encouraging' | 'neutral' | 'playful' | 'direct';
  includeProgress: boolean;
  mentionBenefits: boolean;
  offerAlternatives: boolean;
  adaptiveMessage: string;
}

export interface CrisisProtocol {
  userId: string;
  triggerKeywords: string[];
  escalationLevels: EscalationLevel[];
  emergencyContacts: EmergencyContact[];
  professionalResources: ProfessionalResource[];
}

export interface EscalationLevel {
  level: 1 | 2 | 3 | 4 | 5;
  description: string;
  autoActions: string[];
  humanReviewRequired: boolean;
  timeoutMinutes?: number;
}

export interface ProfessionalResource {
  type: 'crisis_hotline' | 'therapist' | 'psychiatrist' | 'support_group' | 'emergency_services';
  name: string;
  phone?: string;
  website?: string;
  location?: string;
  availability: string;
  specialization?: string[];
}