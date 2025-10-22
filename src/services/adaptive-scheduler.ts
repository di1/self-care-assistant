import { User, Routine, ReminderEvent, EnergyLevel, MoodLevel, Interaction } from '../types';
import { DatabaseService } from './database';

export class AdaptiveSchedulerService {
  private dbService: DatabaseService;

  constructor() {
    this.dbService = new DatabaseService();
  }

  async calculateOptimalReminderTime(
    user: User,
    routine: Routine,
    currentDate: Date
  ): Promise<Date> {
    // Get user's historical patterns
    const recentInteractions = await this.dbService.getUserInteractions(user.userId, 100);
    const userPatterns = this.analyzeUserPatterns(recentInteractions);

    // Base time calculation
    let optimalTime = this.getBaseOptimalTime(routine, currentDate);

    // Adjust based on user energy patterns
    optimalTime = this.adjustForEnergyPatterns(optimalTime, user.adhdProfile.energyPatterns, routine.category);

    // Adjust based on historical success rates
    optimalTime = this.adjustForHistoricalSuccess(optimalTime, userPatterns, routine.routineId);

    // Adjust for ADHD-specific considerations
    optimalTime = this.adjustForADHDFactors(optimalTime, user.adhdProfile.primaryChallenges, routine);

    // Avoid quiet hours
    optimalTime = this.avoidQuietHours(optimalTime, user.preferences.quietHours);

    // Add some variability to prevent habituation
    optimalTime = this.addAdaptiveVariability(optimalTime, user.preferences.reminderFrequency);

    return optimalTime;
  }

  async shouldSendReminder(
    user: User,
    routine: Routine,
    currentTime: Date
  ): Promise<{ shouldSend: boolean; reason: string; delayMinutes?: number }> {
    // Check if it's during quiet hours
    if (this.isQuietHours(currentTime, user.preferences.quietHours)) {
      return {
        shouldSend: false,
        reason: 'Quiet hours active',
        delayMinutes: this.getMinutesUntilQuietHoursEnd(currentTime, user.preferences.quietHours),
      };
    }

    // Check recent interactions to avoid overwhelming
    const recentInteractions = await this.dbService.getUserInteractions(user.userId, 10);
    const recentReminderCount = this.countRecentReminders(recentInteractions, currentTime);

    if (recentReminderCount >= this.getMaxRemindersPerHour(user.preferences.reminderFrequency)) {
      return {
        shouldSend: false,
        reason: 'Too many recent reminders',
        delayMinutes: 60,
      };
    }

    // Check if user seems to be in crisis (based on recent interactions)
    const crisisLevel = this.assessCrisisLevel(recentInteractions);
    if (crisisLevel >= 3) {
      return {
        shouldSend: true,
        reason: 'Crisis support reminder',
      };
    }

    // Check routine completion status
    const hasCompletedToday = await this.hasCompletedRoutineToday(user.userId, routine.routineId);
    if (hasCompletedToday) {
      return {
        shouldSend: false,
        reason: 'Routine already completed today',
      };
    }

    // Adaptive frequency based on user engagement
    const engagementLevel = this.calculateEngagementLevel(recentInteractions);
    const shouldSendBasedOnEngagement = this.shouldSendBasedOnEngagement(
      engagementLevel,
      user.preferences.reminderFrequency,
      currentTime
    );

    return {
      shouldSend: shouldSendBasedOnEngagement,
      reason: shouldSendBasedOnEngagement ? 'Optimal reminder timing' : 'Low engagement period',
    };
  }

  async adaptScheduleBasedOnFeedback(
    user: User,
    routine: Routine,
    feedback: {
      wasHelpful: boolean;
      wasTimingGood: boolean;
      suggestedTime?: string;
      mood: MoodLevel;
      energy: EnergyLevel;
      notes?: string;
    }
  ): Promise<void> {
    const adaptations: any = {};

    // Adjust timing based on feedback
    if (!feedback.wasTimingGood && feedback.suggestedTime) {
      adaptations.preferredTime = feedback.suggestedTime;
    }

    // Adjust frequency based on helpfulness
    if (!feedback.wasHelpful) {
      adaptations.reduceFrequency = true;
    }

    // Store adaptation data for future scheduling
    await this.storeSchedulingFeedback(user.userId, routine.routineId, {
      timestamp: Date.now(),
      feedback,
      adaptations,
    });
  }

  async generatePersonalizedReminderTiming(
    user: User,
    routines: Routine[]
  ): Promise<Map<string, Date[]>> {
    const schedule = new Map<string, Date[]>();
    const today = new Date();
    const conflicts: Date[] = [];

    for (const routine of routines) {
      if (!routine.isActive) continue;

      const timings: Date[] = [];

      // Calculate frequency for the day
      const frequency = this.calculateDailyFrequency(routine.schedule);

      for (let i = 0; i < frequency; i++) {
        let optimalTime = await this.calculateOptimalReminderTime(user, routine, today);

        // Avoid conflicts with other routines (space them out)
        optimalTime = this.avoidConflicts(optimalTime, conflicts);
        conflicts.push(optimalTime);

        // Add to today's schedule
        timings.push(optimalTime);
      }

      schedule.set(routine.routineId, timings);
    }

    return schedule;
  }

  private analyzeUserPatterns(interactions: Interaction[]): any {
    const patterns = {
      mostActiveHours: this.findMostActiveHours(interactions),
      averageResponseTime: this.calculateAverageResponseTime(interactions),
      preferredInteractionTypes: this.getPreferredInteractionTypes(interactions),
      successfulCompletionTimes: this.getSuccessfulCompletionTimes(interactions),
    };

    return patterns;
  }

  private getBaseOptimalTime(routine: Routine, currentDate: Date): Date {
    const baseHours = {
      morning: 7,
      evening: 19,
      hygiene: 8,
      nutrition: [8, 12, 18], // Multiple meal times
      exercise: 16,
      medication: 8,
      mental_health: 20,
      work_preparation: 7,
      wind_down: 21,
    };

    const hours = baseHours[routine.category];
    const optimalTime = new Date(currentDate);

    if (Array.isArray(hours)) {
      // For categories with multiple times (like nutrition), pick the first one
      optimalTime.setHours(hours[0], 0, 0, 0);
    } else {
      optimalTime.setHours(hours || 12, 0, 0, 0);
    }

    return optimalTime;
  }

  private adjustForEnergyPatterns(
    baseTime: Date,
    energyPatterns: any[],
    category: string
  ): Date {
    // Find the user's peak energy time that aligns with the routine category
    const relevantPatterns = energyPatterns.filter(pattern => {
      const timeOfDay = this.getTimeOfDay(baseTime);
      return pattern.timeOfDay === timeOfDay;
    });

    if (relevantPatterns.length > 0) {
      const avgEnergyLevel = relevantPatterns.reduce((sum, p) => sum + p.energyLevel, 0) / relevantPatterns.length;

      // If energy is typically low at this time, shift slightly
      if (avgEnergyLevel < 3) {
        const adjustedTime = new Date(baseTime);
        adjustedTime.setHours(adjustedTime.getHours() + 1); // Shift 1 hour later
        return adjustedTime;
      }
    }

    return baseTime;
  }

  private adjustForHistoricalSuccess(
    baseTime: Date,
    userPatterns: any,
    routineId: string
  ): Date {
    // This would analyze when the user has been most successful with this specific routine
    // For now, use the most active hours as a proxy
    if (userPatterns.mostActiveHours && userPatterns.mostActiveHours.length > 0) {
      const mostActiveHour = userPatterns.mostActiveHours[0];
      const adjustedTime = new Date(baseTime);

      // If the base time is far from the most active hour, adjust slightly
      const hourDiff = Math.abs(baseTime.getHours() - mostActiveHour);
      if (hourDiff > 3) {
        const targetHour = mostActiveHour < baseTime.getHours()
          ? baseTime.getHours() - 1
          : baseTime.getHours() + 1;
        adjustedTime.setHours(targetHour);
      }

      return adjustedTime;
    }

    return baseTime;
  }

  private adjustForADHDFactors(
    baseTime: Date,
    primaryChallenges: string[],
    routine: Routine
  ): Date {
    const adjustedTime = new Date(baseTime);

    // Time blindness - avoid times when rushing
    if (primaryChallenges.includes('time_blindness')) {
      // Avoid typical rush hours (7-9 AM, 5-7 PM)
      const hour = adjustedTime.getHours();
      if ((hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 19)) {
        adjustedTime.setHours(hour >= 17 ? 20 : 10); // Move to calmer times
      }
    }

    // Executive dysfunction - prefer routines when mental energy is higher
    if (primaryChallenges.includes('executive_dysfunction')) {
      // Slightly earlier in the day for better executive function
      if (adjustedTime.getHours() > 16) {
        adjustedTime.setHours(adjustedTime.getHours() - 2);
      }
    }

    // Overwhelm - space out routines more
    if (primaryChallenges.includes('overwhelm')) {
      // Add some buffer time by adjusting minutes
      adjustedTime.setMinutes(adjustedTime.getMinutes() + 15);
    }

    return adjustedTime;
  }

  private avoidQuietHours(baseTime: Date, quietHours: { start: string; end: string }): Date {
    const [startHour, startMinute] = quietHours.start.split(':').map(Number);
    const [endHour, endMinute] = quietHours.end.split(':').map(Number);

    const quietStart = new Date(baseTime);
    quietStart.setHours(startHour, startMinute, 0, 0);

    const quietEnd = new Date(baseTime);
    quietEnd.setHours(endHour, endMinute, 0, 0);

    // Handle overnight quiet hours
    if (quietEnd < quietStart) {
      quietEnd.setDate(quietEnd.getDate() + 1);
    }

    if (baseTime >= quietStart && baseTime <= quietEnd) {
      // Move to after quiet hours
      return new Date(quietEnd.getTime() + 30 * 60 * 1000); // 30 minutes after quiet hours end
    }

    return baseTime;
  }

  private addAdaptiveVariability(
    baseTime: Date,
    reminderFrequency: string
  ): Date {
    const variabilityMinutes = {
      gentle: 30,
      moderate: 15,
      frequent: 10,
    };

    const maxVariability = variabilityMinutes[reminderFrequency as keyof typeof variabilityMinutes] || 15;
    const randomOffset = (Math.random() - 0.5) * 2 * maxVariability; // +/- maxVariability

    const adjustedTime = new Date(baseTime);
    adjustedTime.setMinutes(adjustedTime.getMinutes() + randomOffset);

    return adjustedTime;
  }

  private isQuietHours(currentTime: Date, quietHours: { start: string; end: string }): boolean {
    const [startHour, startMinute] = quietHours.start.split(':').map(Number);
    const [endHour, endMinute] = quietHours.end.split(':').map(Number);

    const currentMinutes = currentTime.getHours() * 60 + currentTime.getMinutes();
    const startMinutes = startHour * 60 + startMinute;
    let endMinutes = endHour * 60 + endMinute;

    // Handle overnight quiet hours
    if (endMinutes < startMinutes) {
      endMinutes += 24 * 60;
      if (currentMinutes < startMinutes) {
        return currentMinutes <= endMinutes - 24 * 60;
      }
    }

    return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
  }

  private getMinutesUntilQuietHoursEnd(
    currentTime: Date,
    quietHours: { start: string; end: string }
  ): number {
    const [endHour, endMinute] = quietHours.end.split(':').map(Number);
    const quietEnd = new Date(currentTime);
    quietEnd.setHours(endHour, endMinute, 0, 0);

    if (quietEnd < currentTime) {
      quietEnd.setDate(quietEnd.getDate() + 1);
    }

    return Math.ceil((quietEnd.getTime() - currentTime.getTime()) / (1000 * 60));
  }

  private countRecentReminders(interactions: Interaction[], currentTime: Date): number {
    const oneHourAgo = new Date(currentTime.getTime() - 60 * 60 * 1000);
    return interactions.filter(
      interaction =>
        interaction.timestamp > oneHourAgo.getTime() &&
        interaction.type === 'routine_check_in'
    ).length;
  }

  private getMaxRemindersPerHour(reminderFrequency: string): number {
    const limits = {
      gentle: 1,
      moderate: 2,
      frequent: 3,
    };
    return limits[reminderFrequency as keyof typeof limits] || 2;
  }

  private assessCrisisLevel(interactions: Interaction[]): number {
    const crisisKeywords = ['crisis', 'help', 'overwhelmed', 'can\'t cope', 'panic'];
    let crisisScore = 0;

    interactions.slice(0, 5).forEach(interaction => { // Check last 5 interactions
      const message = interaction.content.message.toLowerCase();
      crisisKeywords.forEach(keyword => {
        if (message.includes(keyword)) {
          crisisScore += 1;
        }
      });
    });

    return Math.min(crisisScore, 5);
  }

  private async hasCompletedRoutineToday(userId: string, routineId: string): Promise<boolean> {
    const interactions = await this.dbService.getUserInteractions(userId, 20);
    const today = new Date().toDateString();

    return interactions.some(interaction => {
      const interactionDate = new Date(interaction.timestamp).toDateString();
      return (
        interactionDate === today &&
        interaction.type === 'task_completion' &&
        interaction.content.metadata?.routineId === routineId
      );
    });
  }

  private calculateEngagementLevel(interactions: Interaction[]): number {
    if (interactions.length === 0) return 0;

    const recentInteractions = interactions.slice(0, 10);
    const responseRate = recentInteractions.filter(i => i.agentResponse).length / recentInteractions.length;
    const avgResponseTime = this.calculateAverageResponseTime(recentInteractions);

    // Higher engagement = more responses and faster response times
    const engagementScore = (responseRate * 0.7) + ((60 - Math.min(avgResponseTime, 60)) / 60 * 0.3);
    return Math.min(engagementScore, 1);
  }

  private shouldSendBasedOnEngagement(
    engagementLevel: number,
    reminderFrequency: string,
    currentTime: Date
  ): boolean {
    const baseThresholds = {
      gentle: 0.3,
      moderate: 0.5,
      frequent: 0.7,
    };

    const threshold = baseThresholds[reminderFrequency as keyof typeof baseThresholds] || 0.5;

    // Lower threshold during peak engagement hours (but don't spam)
    const hour = currentTime.getHours();
    const isPeakHour = (hour >= 8 && hour <= 10) || (hour >= 18 && hour <= 20);

    return engagementLevel >= (isPeakHour ? threshold * 0.8 : threshold);
  }

  private async storeSchedulingFeedback(
    userId: string,
    routineId: string,
    feedbackData: any
  ): Promise<void> {
    // This would store feedback for machine learning
    console.log('Storing scheduling feedback:', { userId, routineId, feedbackData });
  }

  private calculateDailyFrequency(schedule: any): number {
    switch (schedule.frequency.type) {
      case 'daily':
        return 1;
      case 'weekly':
        return Math.ceil(7 / (schedule.frequency.interval || 7));
      default:
        return 1;
    }
  }

  private avoidConflicts(proposedTime: Date, conflicts: Date[]): Date {
    const MINIMUM_GAP_MINUTES = 30;
    let adjustedTime = new Date(proposedTime);

    let hasConflict = true;
    let attempts = 0;

    while (hasConflict && attempts < 10) {
      hasConflict = conflicts.some(conflictTime => {
        const timeDiff = Math.abs(adjustedTime.getTime() - conflictTime.getTime());
        return timeDiff < MINIMUM_GAP_MINUTES * 60 * 1000;
      });

      if (hasConflict) {
        adjustedTime.setMinutes(adjustedTime.getMinutes() + MINIMUM_GAP_MINUTES);
        attempts++;
      }
    }

    return adjustedTime;
  }

  // Helper methods for pattern analysis
  private findMostActiveHours(interactions: Interaction[]): number[] {
    const hourCounts: { [hour: number]: number } = {};

    interactions.forEach(interaction => {
      const hour = new Date(interaction.timestamp).getHours();
      hourCounts[hour] = (hourCounts[hour] || 0) + 1;
    });

    return Object.entries(hourCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([hour]) => parseInt(hour));
  }

  private calculateAverageResponseTime(interactions: Interaction[]): number {
    // This would calculate how quickly the user typically responds
    return 30; // Default 30 minutes
  }

  private getPreferredInteractionTypes(interactions: Interaction[]): string[] {
    const typeCounts: { [type: string]: number } = {};

    interactions.forEach(interaction => {
      typeCounts[interaction.type] = (typeCounts[interaction.type] || 0) + 1;
    });

    return Object.entries(typeCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([type]) => type);
  }

  private getSuccessfulCompletionTimes(interactions: Interaction[]): number[] {
    return interactions
      .filter(i => i.type === 'task_completion')
      .map(i => new Date(i.timestamp).getHours());
  }

  private getTimeOfDay(date: Date): string {
    const hour = date.getHours();
    if (hour < 12) return 'morning';
    if (hour < 17) return 'afternoon';
    if (hour < 21) return 'evening';
    return 'night';
  }
}