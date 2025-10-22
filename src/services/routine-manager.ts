import { v4 as uuidv4 } from 'uuid';
import { Routine, Task, User, Schedule, RoutineAdjustment, EnergyLevel, MoodLevel } from '../types';
import { DatabaseService } from './database';

export class RoutineManagerService {
  private dbService: DatabaseService;

  constructor() {
    this.dbService = new DatabaseService();
  }

  async createRoutine(
    userId: string,
    routineData: Omit<Routine, 'routineId' | 'userId' | 'createdAt' | 'updatedAt'>
  ): Promise<Routine> {
    const routine: Routine = {
      routineId: uuidv4(),
      userId,
      ...routineData,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    // Add unique IDs to tasks if not provided
    routine.tasks = routine.tasks.map(task => ({
      ...task,
      taskId: task.taskId || uuidv4(),
    }));

    await this.dbService.createRoutine(routine);
    return routine;
  }

  async getUserRoutines(userId: string): Promise<Routine[]> {
    return await this.dbService.getUserRoutines(userId);
  }

  async getActiveRoutines(userId: string): Promise<Routine[]> {
    const routines = await this.getUserRoutines(userId);
    return routines.filter(routine => routine.isActive);
  }

  async updateRoutine(
    userId: string,
    routineId: string,
    updates: Partial<Routine>
  ): Promise<void> {
    await this.dbService.updateRoutine(userId, routineId, updates);
  }

  async adaptRoutineForContext(
    routine: Routine,
    currentMood: MoodLevel,
    currentEnergy: EnergyLevel,
    timeConstraints?: { availableMinutes: number }
  ): Promise<RoutineAdjustment[]> {
    const adjustments: RoutineAdjustment[] = [];

    // Adjust based on energy level
    if (currentEnergy <= 2) {
      // Low energy - simplify routine
      const simplifiedTasks = this.simplifyTasksForLowEnergy(routine.tasks);
      if (simplifiedTasks.length < routine.tasks.length) {
        adjustments.push({
          routineId: routine.routineId,
          adjustmentType: 'simplify',
          modifiedTasks: simplifiedTasks,
          reason: 'Simplified routine due to low energy level',
        });
      }
    }

    // Adjust based on mood
    if (currentMood <= 2) {
      // Low mood - break down complex tasks
      const brokenDownTasks = this.breakDownComplexTasks(routine.tasks);
      if (brokenDownTasks.length > routine.tasks.length) {
        adjustments.push({
          routineId: routine.routineId,
          adjustmentType: 'break_down',
          modifiedTasks: brokenDownTasks,
          reason: 'Broke down tasks due to low mood for easier completion',
        });
      }
    }

    // Adjust based on time constraints
    if (timeConstraints) {
      const totalEstimatedTime = routine.tasks.reduce(
        (total, task) => total + task.estimatedDuration,
        0
      );

      if (totalEstimatedTime > timeConstraints.availableMinutes) {
        const prioritizedTasks = this.prioritizeTasksForTime(
          routine.tasks,
          timeConstraints.availableMinutes
        );

        adjustments.push({
          routineId: routine.routineId,
          adjustmentType: 'simplify',
          modifiedTasks: prioritizedTasks,
          reason: `Adjusted routine to fit ${timeConstraints.availableMinutes} minute time window`,
        });
      }
    }

    return adjustments;
  }

  async getOptimalScheduleTime(
    routine: Routine,
    user: User,
    currentDate: Date
  ): Promise<Date | null> {
    if (routine.schedule.type === 'fixed' && routine.schedule.fixedTime) {
      return this.parseTimeToDate(routine.schedule.fixedTime, currentDate);
    }

    if (routine.schedule.type === 'flexible' && routine.schedule.flexibleWindow) {
      return this.findOptimalTimeInWindow(
        routine,
        user,
        routine.schedule.flexibleWindow,
        currentDate
      );
    }

    if (routine.schedule.type === 'adaptive') {
      return this.calculateAdaptiveTime(routine, user, currentDate);
    }

    return null;
  }

  async markTaskComplete(
    userId: string,
    routineId: string,
    taskId: string,
    completionData: {
      completedAt: number;
      actualDuration?: number;
      difficulty?: 1 | 2 | 3 | 4 | 5;
      notes?: string;
    }
  ): Promise<void> {
    const routine = await this.dbService.getRoutine(userId, routineId);
    if (!routine) {
      throw new Error('Routine not found');
    }

    // Update task completion status
    const updatedTasks = routine.tasks.map(task => {
      if (task.taskId === taskId) {
        return {
          ...task,
          completed: true,
          completionData,
        };
      }
      return task;
    });

    await this.dbService.updateRoutine(userId, routineId, {
      tasks: updatedTasks,
      updatedAt: Date.now(),
    });

    // Learn from completion data for future adaptations
    await this.learnFromCompletion(routine, taskId, completionData);
  }

  async suggestRoutineImprovements(
    routine: Routine,
    user: User,
    recentCompletions: any[]
  ): Promise<string[]> {
    const suggestions: string[] = [];

    // Analyze completion patterns
    const completionRate = this.calculateCompletionRate(recentCompletions);
    if (completionRate < 0.7) {
      suggestions.push('Consider breaking down tasks into smaller, more manageable steps');
    }

    // Analyze timing patterns
    const averageCompletionTime = this.calculateAverageCompletionTime(recentCompletions);
    const estimatedTime = routine.tasks.reduce((total, task) => total + task.estimatedDuration, 0);

    if (averageCompletionTime > estimatedTime * 1.5) {
      suggestions.push('Tasks may be taking longer than expected - consider adjusting time estimates');
    }

    // Check for ADHD-specific optimizations
    if (user.adhdProfile.primaryChallenges.includes('executive_dysfunction')) {
      suggestions.push('Consider adding a 5-minute prep step before starting the routine');
    }

    if (user.adhdProfile.primaryChallenges.includes('time_blindness')) {
      suggestions.push('Add timer reminders for each task to help with time awareness');
    }

    return suggestions;
  }

  private simplifyTasksForLowEnergy(tasks: Task[]): Partial<Task>[] {
    return tasks
      .filter(task => task.priority <= 2 || !task.isOptional) // Keep high priority and required tasks
      .map(task => ({
        ...task,
        estimatedDuration: Math.ceil(task.estimatedDuration * 0.7), // Reduce time estimates
        adaptiveInstructions: 'Take your time and focus on just getting started',
      }));
  }

  private breakDownComplexTasks(tasks: Task[]): Partial<Task>[] {
    const brokenDownTasks: Partial<Task>[] = [];

    tasks.forEach(task => {
      if (task.estimatedDuration > 15) {
        // Break down tasks longer than 15 minutes
        const numberOfSubtasks = Math.ceil(task.estimatedDuration / 10);
        const subtaskDuration = Math.ceil(task.estimatedDuration / numberOfSubtasks);

        for (let i = 0; i < numberOfSubtasks; i++) {
          brokenDownTasks.push({
            taskId: `${task.taskId}_part_${i + 1}`,
            name: `${task.name} (Part ${i + 1}/${numberOfSubtasks})`,
            description: task.description,
            estimatedDuration: subtaskDuration,
            priority: task.priority,
            isOptional: task.isOptional,
            adaptiveInstructions: `Focus on just this part - you're making progress!`,
          });
        }
      } else {
        brokenDownTasks.push(task);
      }
    });

    return brokenDownTasks;
  }

  private prioritizeTasksForTime(tasks: Task[], availableMinutes: number): Partial<Task>[] {
    // Sort by priority (1 = highest) and keep within time limit
    const sortedTasks = [...tasks].sort((a, b) => a.priority - b.priority);
    const selectedTasks: Partial<Task>[] = [];
    let totalTime = 0;

    for (const task of sortedTasks) {
      if (totalTime + task.estimatedDuration <= availableMinutes) {
        selectedTasks.push(task);
        totalTime += task.estimatedDuration;
      } else if (!task.isOptional) {
        // Include required tasks even if they push over time
        selectedTasks.push({
          ...task,
          adaptiveInstructions: 'This is essential - do your best with the time available',
        });
      }
    }

    return selectedTasks;
  }

  private parseTimeToDate(timeString: string, baseDate: Date): Date {
    const [hours, minutes] = timeString.split(':').map(Number);
    const date = new Date(baseDate);
    date.setHours(hours, minutes, 0, 0);
    return date;
  }

  private async findOptimalTimeInWindow(
    routine: Routine,
    user: User,
    window: { start: string; end: string },
    currentDate: Date
  ): Promise<Date> {
    // Use user's energy patterns to find optimal time within window
    const startTime = this.parseTimeToDate(window.start, currentDate);
    const endTime = this.parseTimeToDate(window.end, currentDate);

    // Find user's peak energy time for this routine category
    const optimalHour = this.findOptimalHourForCategory(
      routine.category,
      user.adhdProfile.energyPatterns
    );

    const optimalTime = new Date(currentDate);
    optimalTime.setHours(optimalHour, 0, 0, 0);

    // If optimal time is within window, use it; otherwise use window start
    if (optimalTime >= startTime && optimalTime <= endTime) {
      return optimalTime;
    }

    return startTime;
  }

  private async calculateAdaptiveTime(
    routine: Routine,
    user: User,
    currentDate: Date
  ): Promise<Date> {
    // This would analyze user's historical completion patterns
    // For now, return a default based on routine category
    const categoryOptimalHours = {
      morning: 7,
      evening: 19,
      hygiene: 8,
      nutrition: 12,
      exercise: 16,
      medication: 8,
      mental_health: 20,
      work_preparation: 8,
      wind_down: 21,
    };

    const hour = categoryOptimalHours[routine.category] || 12;
    const adaptiveTime = new Date(currentDate);
    adaptiveTime.setHours(hour, 0, 0, 0);

    return adaptiveTime;
  }

  private findOptimalHourForCategory(
    category: string,
    energyPatterns: any[]
  ): number {
    // Default optimal times for different categories
    const defaults = {
      morning: 7,
      evening: 19,
      hygiene: 8,
      nutrition: 12,
      exercise: 16,
      medication: 8,
      mental_health: 20,
      work_preparation: 8,
      wind_down: 21,
    };

    return defaults[category as keyof typeof defaults] || 12;
  }

  private async learnFromCompletion(
    routine: Routine,
    taskId: string,
    completionData: any
  ): Promise<void> {
    // This would implement machine learning to adapt routines
    // For now, just log the data for future analysis
    console.log('Learning from completion:', {
      routineId: routine.routineId,
      taskId,
      completionData,
    });
  }

  private calculateCompletionRate(completions: any[]): number {
    if (completions.length === 0) return 0;
    const completed = completions.filter(c => c.completed).length;
    return completed / completions.length;
  }

  private calculateAverageCompletionTime(completions: any[]): number {
    const durations = completions
      .filter(c => c.actualDuration)
      .map(c => c.actualDuration);

    if (durations.length === 0) return 0;
    return durations.reduce((a, b) => a + b, 0) / durations.length;
  }
}