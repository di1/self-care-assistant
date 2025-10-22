export interface User {
  userId: string;
  name: string;
  email: string;
  adhdProfile: ADHDProfile;
  preferences: UserPreferences;
  createdAt: number;
  updatedAt: number;
  emergencyContacts?: EmergencyContact[];
}

export interface ADHDProfile {
  primaryChallenges: string[];
  energyPatterns: EnergyPattern[];
  communicationStyle: 'direct' | 'gentle' | 'encouraging';
  reminderFrequency: 'low' | 'medium' | 'high';
  motivationStyle: 'achievement' | 'social' | 'intrinsic';
  successfulStrategies?: string[];
  triggerFactors?: string[];
}

export interface EnergyPattern {
  timeRange: string;
  energyLevel: number;
  focusLevel: number;
  notes?: string;
}

export interface UserPreferences {
  notifications: NotificationPreferences;
  ui: UIPreferences;
  privacy: PrivacyPreferences;
  timezone?: string;
  reminderFrequency?: 'gentle' | 'moderate' | 'frequent';
  preferredChannels?: ('push' | 'email' | 'sms')[];
  quietHours?: {
    start: string;
    end: string;
  };
}

export interface NotificationPreferences {
  enabled: boolean;
  channels: ('push' | 'email' | 'sms')[];
  quietHours: {
    start: string;
    end: string;
  };
  urgencyLevels: {
    routine: boolean;
    mood: boolean;
    crisis: boolean;
  };
}

export interface UIPreferences {
  theme: 'light' | 'dark' | 'auto';
  colorContrast: 'normal' | 'high';
  fontSize: 'small' | 'medium' | 'large';
  animations: boolean;
  sounds: boolean;
}

export interface PrivacyPreferences {
  dataRetention: number;
  shareProgress: boolean;
  analyticsOptIn: boolean;
}

export interface Routine {
  routineId?: string;
  userId: string;
  name: string;
  description: string;
  category: string;
  steps?: RoutineStep[];
  schedule: Schedule;
  isActive: boolean;
  difficulty?: 1 | 2 | 3 | 4 | 5;
  estimatedDuration?: number;
  tags?: string[];
  createdAt?: number;
  updatedAt?: number;
  tasks?: RoutineTask[];
  adaptiveSettings?: any;
}

export interface RoutineStep {
  stepId: string;
  order: number;
  title: string;
  description?: string;
  estimatedDuration: number;
  isOptional: boolean;
  dependencies?: string[];
}

export interface Schedule {
  type: 'daily' | 'weekly' | 'flexible' | 'one-time' | 'fixed' | 'adaptive';
  days?: number[];
  times?: string[];
  flexibility: {
    windowMinutes: number;
    skipAllowed: boolean;
    rescheduleAllowed: boolean;
  };
  fixedTime?: string;
  flexibleWindow?: {
    start: string;
    end: string;
  };
  frequency?: {
    times: number;
    period: 'daily' | 'weekly';
  };
}

export interface ChatMessage {
  id: string;
  userId?: string;
  message?: string;
  response?: string;
  timestamp: number;
  type?: string;
  content?: string;
  suggestions?: Array<{
    type: string;
    content: string;
    actionable: boolean;
    priority: number;
  }>;
  routineAdjustments?: any[];
  escalationRequired?: boolean;
  context?: {
    mood?: number;
    energy?: number;
    recentRoutines?: string[];
    location?: string;
    currentMood?: MoodLevel;
    currentEnergy?: EnergyLevel;
  };
}

export interface ChatResponse {
  message: string;
  suggestions?: Array<{
    type: string;
    content: string;
    actionable: boolean;
    priority: number;
  }>;
  routineAdjustments?: any[];
  escalationRequired?: boolean;
  followUpIn?: number;
  timestamp: number;
}

export interface RoutineListResponse {
  routines: Routine[];
  suggestions: Array<{
    routineId: string;
    suggestions: any[];
  }>;
  userProfile?: {
    primaryChallenges: string[];
    energyPatterns: EnergyPattern[];
  };
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Additional types needed by components
export type MoodLevel = 1 | 2 | 3 | 4 | 5;
export type EnergyLevel = 1 | 2 | 3 | 4 | 5;

export type ADHDChallenge =
  | 'time_management'
  | 'organization'
  | 'focus_concentration'
  | 'impulse_control'
  | 'emotional_regulation'
  | 'task_initiation'
  | 'working_memory'
  | 'planning_prioritization'
  | 'executive_dysfunction'
  | 'time_blindness'
  | 'routine_disruption'
  | 'overwhelm'
  | 'motivation_gaps'
  | 'hyperfocus'
  | 'rejection_sensitivity';

export type RoutineCategory =
  | 'morning'
  | 'evening'
  | 'work'
  | 'exercise'
  | 'health'
  | 'social'
  | 'household'
  | 'selfcare'
  | 'hygiene'
  | 'nutrition'
  | 'medication'
  | 'mental_health'
  | 'work_preparation'
  | 'wind_down';

export interface EmergencyContact {
  id: string;
  name: string;
  relationship: string;
  phone: string;
  email?: string;
  isPrimary: boolean;
}

export interface RoutineTask {
  taskId: string;
  name: string;
  estimatedDuration: number;
  priority: 1 | 2 | 3;
  isOptional: boolean;
  completed?: boolean;
  completedAt?: number;
}