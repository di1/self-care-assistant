// Re-export backend types for frontend use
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
    start: string;
    end: string;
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
  times: string[];
  effectDuration: number;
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
  estimatedDuration: number;
  priority: 1 | 2 | 3;
  prerequisites?: string[];
  isOptional: boolean;
  adaptiveInstructions?: string;
  completed?: boolean;
  completionData?: TaskCompletionData;
}

export interface TaskCompletionData {
  completedAt: number;
  actualDuration?: number;
  difficulty?: 1 | 2 | 3 | 4 | 5;
  notes?: string;
}

export interface Schedule {
  type: 'fixed' | 'flexible' | 'adaptive';
  fixedTime?: string;
  flexibleWindow?: {
    start: string;
    end: string;
  };
  frequency: ScheduleFrequency;
  daysOfWeek?: number[];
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

export interface ChatMessage {
  id: string;
  type: 'user' | 'agent';
  content: string;
  timestamp: number;
  context?: MessageContext;
  suggestions?: Suggestion[];
  routineAdjustments?: RoutineAdjustment[];
  escalationRequired?: boolean;
}

export interface MessageContext {
  currentMood?: MoodLevel;
  currentEnergy?: EnergyLevel;
  recentRoutines?: string[];
  location?: string;
}

export type MoodLevel = 1 | 2 | 3 | 4 | 5;
export type EnergyLevel = 1 | 2 | 3 | 4 | 5;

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

// Frontend-specific types
export interface DashboardStats {
  completedToday: number;
  totalRoutines: number;
  currentStreak: number;
  weeklyProgress: number;
}

export interface ProgressData {
  date: string;
  completed: number;
  total: number;
  mood?: number;
  energy?: number;
}

export interface NotificationState {
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  timestamp: number;
  id: string;
}

export interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  component: React.ComponentType<any>;
  validation?: (data: any) => boolean;
}

export interface FormErrors {
  [key: string]: string;
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface RoutineListResponse {
  routines: Routine[];
  suggestions?: Array<{
    routineId: string;
    suggestions: string[];
  }>;
  userProfile?: {
    primaryChallenges: ADHDChallenge[];
    energyPatterns: EnergyPattern[];
  };
}

export interface ChatResponse {
  message: string;
  suggestions?: Suggestion[];
  routineAdjustments?: RoutineAdjustment[];
  escalationRequired?: boolean;
  followUpIn?: number;
  timestamp: number;
}