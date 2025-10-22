import { DatabaseService } from './database';
import { User, Interaction, MoodLevel, EnergyLevel, InteractionContext } from '../types';

export interface MoodEnergyEntry {
  userId: string;
  timestamp: number;
  mood: MoodLevel;
  energy: EnergyLevel;
  notes?: string;
  triggers?: string[];
  context?: {
    timeOfDay: string;
    dayOfWeek: number;
    weather?: string;
    location?: string;
    activities?: string[];
    medicationTaken?: boolean;
  };
}

export interface MoodEnergyPattern {
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
  averageMood: number;
  averageEnergy: number;
  consistency: number; // 0-1, how consistent the pattern is
  sampleSize: number;
}

export interface MoodEnergyTrend {
  period: 'daily' | 'weekly' | 'monthly';
  startDate: string;
  endDate: string;
  moodTrend: 'improving' | 'declining' | 'stable';
  energyTrend: 'improving' | 'declining' | 'stable';
  averageMood: number;
  averageEnergy: number;
  volatility: number; // 0-1, how much variation there is
}

export interface MoodEnergyInsights {
  patterns: MoodEnergyPattern[];
  trends: MoodEnergyTrend[];
  correlations: {
    moodEnergyCorrelation: number;
    medicationCorrelation?: number;
    activityCorrelations: Array<{
      activity: string;
      moodImpact: number;
      energyImpact: number;
      confidence: number;
    }>;
  };
  recommendations: string[];
  concernFlags: Array<{
    type: 'low_mood_streak' | 'low_energy_streak' | 'high_volatility' | 'declining_trend';
    severity: 'low' | 'medium' | 'high';
    description: string;
    duration: number; // days
  }>;
}

export class MoodEnergyTrackerService {
  private dbService: DatabaseService;

  constructor() {
    this.dbService = new DatabaseService();
  }

  async recordMoodEnergy(entry: MoodEnergyEntry): Promise<void> {
    // Store as an interaction for consistency with existing data model
    const interaction: Interaction = {
      userId: entry.userId,
      timestamp: entry.timestamp,
      type: 'mood_assessment',
      content: {
        message: `Mood: ${entry.mood}/5, Energy: ${entry.energy}/5`,
        metadata: {
          mood: entry.mood,
          energy: entry.energy,
          notes: entry.notes,
          triggers: entry.triggers,
          context: entry.context,
        },
      },
      context: {
        currentMood: entry.mood,
        currentEnergy: entry.energy,
        timeOfDay: entry.context?.timeOfDay || new Date().toLocaleTimeString(),
        dayOfWeek: entry.context?.dayOfWeek || new Date().getDay(),
        isWeekend: [0, 6].includes(entry.context?.dayOfWeek || new Date().getDay()),
        location: entry.context?.location as 'home' | 'work' | 'other' | undefined,
      },
    };

    await this.dbService.recordInteraction(interaction);
  }

  async getMoodEnergyHistory(
    userId: string,
    days: number = 30
  ): Promise<MoodEnergyEntry[]> {
    const interactions = await this.dbService.getUserInteractions(userId, 1000);
    const cutoffTime = Date.now() - (days * 24 * 60 * 60 * 1000);

    return interactions
      .filter(i =>
        i.type === 'mood_assessment' &&
        i.timestamp >= cutoffTime &&
        i.context?.currentMood &&
        i.context?.currentEnergy
      )
      .map(i => ({
        userId: i.userId,
        timestamp: i.timestamp,
        mood: i.context!.currentMood!,
        energy: i.context!.currentEnergy!,
        notes: i.content.metadata?.notes,
        triggers: i.content.metadata?.triggers,
        context: i.content.metadata?.context,
      }))
      .sort((a, b) => b.timestamp - a.timestamp);
  }

  async analyzeMoodEnergyPatterns(userId: string): Promise<MoodEnergyInsights> {
    const history = await this.getMoodEnergyHistory(userId, 90); // 3 months of data

    if (history.length < 7) {
      // Not enough data for meaningful analysis
      return {
        patterns: [],
        trends: [],
        correlations: {
          moodEnergyCorrelation: 0,
          activityCorrelations: [],
        },
        recommendations: [
          'Keep tracking your mood and energy for at least a week to see patterns',
          'Try to record entries at different times of day for better insights',
        ],
        concernFlags: [],
      };
    }

    const patterns = this.identifyTimeOfDayPatterns(history);
    const trends = this.analyzeTrends(history);
    const correlations = this.analyzeCorrelations(history);
    const recommendations = this.generateRecommendations(history, patterns, trends);
    const concernFlags = this.identifyConcernFlags(history, trends);

    return {
      patterns,
      trends,
      correlations,
      recommendations,
      concernFlags,
    };
  }

  async getCurrentMoodEnergyContext(userId: string): Promise<{
    currentMood?: MoodLevel;
    currentEnergy?: EnergyLevel;
    recentTrend: 'improving' | 'declining' | 'stable';
    timeOptimalness: 'optimal' | 'suboptimal' | 'unknown';
    suggestions: string[];
  }> {
    const recentEntries = await this.getMoodEnergyHistory(userId, 7);

    if (recentEntries.length === 0) {
      return {
        recentTrend: 'unknown' as any,
        timeOptimalness: 'unknown',
        suggestions: ['Consider tracking your mood and energy to get personalized insights'],
      };
    }

    const latest = recentEntries[0];
    const trend = this.calculateRecentTrend(recentEntries);
    const patterns = this.identifyTimeOfDayPatterns(recentEntries);
    const timeOptimalness = this.assessTimeOptimalness(latest, patterns);
    const suggestions = this.generateContextualSuggestions(latest, trend, timeOptimalness);

    return {
      currentMood: latest.mood,
      currentEnergy: latest.energy,
      recentTrend: trend,
      timeOptimalness,
      suggestions,
    };
  }

  async getOptimalTimingRecommendations(userId: string): Promise<{
    bestMoodTimes: string[];
    bestEnergyTimes: string[];
    worstMoodTimes: string[];
    worstEnergyTimes: string[];
    recommendations: Array<{
      activity: string;
      recommendedTimes: string[];
      reason: string;
    }>;
  }> {
    const history = await this.getMoodEnergyHistory(userId, 30);
    const patterns = this.identifyTimeOfDayPatterns(history);

    const sortedByMood = [...patterns].sort((a, b) => b.averageMood - a.averageMood);
    const sortedByEnergy = [...patterns].sort((a, b) => b.averageEnergy - a.averageEnergy);

    const bestMoodTimes = sortedByMood.slice(0, 2).map(p => p.timeOfDay);
    const bestEnergyTimes = sortedByEnergy.slice(0, 2).map(p => p.timeOfDay);
    const worstMoodTimes = sortedByMood.slice(-2).map(p => p.timeOfDay);
    const worstEnergyTimes = sortedByEnergy.slice(-2).map(p => p.timeOfDay);

    const recommendations = [
      {
        activity: 'Exercise or physical activity',
        recommendedTimes: bestEnergyTimes,
        reason: 'Your energy levels are typically highest during these times',
      },
      {
        activity: 'Creative or challenging work',
        recommendedTimes: bestMoodTimes.filter(t => bestEnergyTimes.includes(t)),
        reason: 'Times when both mood and energy are optimal',
      },
      {
        activity: 'Self-care and relaxation',
        recommendedTimes: worstMoodTimes,
        reason: 'Gentle activities during lower mood periods can help',
      },
      {
        activity: 'Light, routine tasks',
        recommendedTimes: worstEnergyTimes,
        reason: 'Save demanding tasks for when you have more energy',
      },
    ];

    return {
      bestMoodTimes,
      bestEnergyTimes,
      worstMoodTimes,
      worstEnergyTimes,
      recommendations: recommendations.filter(r => r.recommendedTimes.length > 0),
    };
  }

  private identifyTimeOfDayPatterns(history: MoodEnergyEntry[]): MoodEnergyPattern[] {
    const timeGroups = {
      morning: history.filter(e => {
        const hour = new Date(e.timestamp).getHours();
        return hour >= 6 && hour < 12;
      }),
      afternoon: history.filter(e => {
        const hour = new Date(e.timestamp).getHours();
        return hour >= 12 && hour < 17;
      }),
      evening: history.filter(e => {
        const hour = new Date(e.timestamp).getHours();
        return hour >= 17 && hour < 21;
      }),
      night: history.filter(e => {
        const hour = new Date(e.timestamp).getHours();
        return hour >= 21 || hour < 6;
      }),
    };

    return Object.entries(timeGroups)
      .map(([timeOfDay, entries]) => {
        if (entries.length === 0) {
          return null;
        }

        const moods = entries.map(e => e.mood);
        const energies = entries.map(e => e.energy);

        const averageMood = moods.reduce((a, b) => a + b, 0) / moods.length;
        const averageEnergy = energies.reduce((a, b) => a + b, 0) / energies.length;

        // Calculate consistency (inverse of standard deviation)
        const moodVariance = this.calculateVariance(moods);
        const energyVariance = this.calculateVariance(energies);
        const consistency = 1 / (1 + Math.sqrt((moodVariance + energyVariance) / 2));

        return {
          timeOfDay: timeOfDay as 'morning' | 'afternoon' | 'evening' | 'night',
          averageMood: Math.round(averageMood * 10) / 10,
          averageEnergy: Math.round(averageEnergy * 10) / 10,
          consistency: Math.round(consistency * 100) / 100,
          sampleSize: entries.length,
        };
      })
      .filter((pattern): pattern is MoodEnergyPattern => pattern !== null);
  }

  private analyzeTrends(history: MoodEnergyEntry[]): MoodEnergyTrend[] {
    const trends: MoodEnergyTrend[] = [];

    // Weekly trend
    const weeklyData = this.groupByWeek(history);
    if (weeklyData.length >= 2) {
      trends.push(this.calculateTrend(weeklyData, 'weekly'));
    }

    // Monthly trend (if enough data)
    if (history.length >= 30) {
      const monthlyData = this.groupByMonth(history);
      if (monthlyData.length >= 2) {
        trends.push(this.calculateTrend(monthlyData, 'monthly'));
      }
    }

    return trends;
  }

  private analyzeCorrelations(history: MoodEnergyEntry[]): {
    moodEnergyCorrelation: number;
    medicationCorrelation?: number;
    activityCorrelations: Array<{
      activity: string;
      moodImpact: number;
      energyImpact: number;
      confidence: number;
    }>;
  } {
    const moods = history.map(e => e.mood);
    const energies = history.map(e => e.energy);

    const moodEnergyCorrelation = this.calculateCorrelation(moods, energies);

    // Analyze activity correlations
    const activityGroups: { [activity: string]: MoodEnergyEntry[] } = {};

    history.forEach(entry => {
      if (entry.context?.activities) {
        entry.context.activities.forEach(activity => {
          if (!activityGroups[activity]) {
            activityGroups[activity] = [];
          }
          activityGroups[activity].push(entry);
        });
      }
    });

    const activityCorrelations = Object.entries(activityGroups)
      .filter(([_, entries]) => entries.length >= 3) // Need at least 3 data points
      .map(([activity, entries]) => {
        const activityMoods = entries.map(e => e.mood);
        const activityEnergies = entries.map(e => e.energy);

        const avgMood = activityMoods.reduce((a, b) => a + b, 0) / activityMoods.length;
        const avgEnergy = activityEnergies.reduce((a, b) => a + b, 0) / activityEnergies.length;

        const overallAvgMood = moods.reduce((a, b) => a + b, 0) / moods.length;
        const overallAvgEnergy = energies.reduce((a, b) => a + b, 0) / energies.length;

        return {
          activity,
          moodImpact: Math.round((avgMood - overallAvgMood) * 100) / 100,
          energyImpact: Math.round((avgEnergy - overallAvgEnergy) * 100) / 100,
          confidence: Math.min(entries.length / 10, 1), // More entries = higher confidence
        };
      })
      .sort((a, b) => Math.abs(b.moodImpact + b.energyImpact) - Math.abs(a.moodImpact + a.energyImpact));

    return {
      moodEnergyCorrelation: Math.round(moodEnergyCorrelation * 100) / 100,
      activityCorrelations: activityCorrelations.slice(0, 10), // Top 10 correlations
    };
  }

  private generateRecommendations(
    history: MoodEnergyEntry[],
    patterns: MoodEnergyPattern[],
    trends: MoodEnergyTrend[]
  ): string[] {
    const recommendations: string[] = [];

    // Pattern-based recommendations
    const bestPattern = patterns.reduce((best, current) =>
      (current.averageMood + current.averageEnergy) > (best.averageMood + best.averageEnergy) ? current : best
    );

    if (bestPattern) {
      recommendations.push(
        `Your ${bestPattern.timeOfDay} appears to be your optimal time - consider scheduling important tasks then`
      );
    }

    // Trend-based recommendations
    const recentTrend = trends.find(t => t.period === 'weekly');
    if (recentTrend) {
      if (recentTrend.moodTrend === 'declining') {
        recommendations.push('Your mood has been declining recently - consider reaching out for support');
      }
      if (recentTrend.energyTrend === 'declining') {
        recommendations.push('Your energy levels are dropping - ensure you\'re getting enough sleep and nutrition');
      }
      if (recentTrend.volatility > 0.7) {
        recommendations.push('Your mood and energy are quite variable - consistent routines might help stabilize them');
      }
    }

    // General ADHD-specific recommendations
    const avgMood = history.reduce((sum, e) => sum + e.mood, 0) / history.length;
    const avgEnergy = history.reduce((sum, e) => sum + e.energy, 0) / history.length;

    if (avgMood < 3) {
      recommendations.push('Consider incorporating mood-boosting activities like light exercise or social connection');
    }

    if (avgEnergy < 3) {
      recommendations.push('Focus on energy management - break tasks into smaller chunks and take regular breaks');
    }

    return recommendations.slice(0, 5); // Limit to top 5 recommendations
  }

  private identifyConcernFlags(
    history: MoodEnergyEntry[],
    trends: MoodEnergyTrend[]
  ): Array<{
    type: 'low_mood_streak' | 'low_energy_streak' | 'high_volatility' | 'declining_trend';
    severity: 'low' | 'medium' | 'high';
    description: string;
    duration: number;
  }> {
    const concerns: Array<any> = [];

    // Check for low mood streaks
    let lowMoodStreak = 0;
    let maxLowMoodStreak = 0;

    for (const entry of history.slice().reverse()) {
      if (entry.mood <= 2) {
        lowMoodStreak++;
        maxLowMoodStreak = Math.max(maxLowMoodStreak, lowMoodStreak);
      } else {
        lowMoodStreak = 0;
      }
    }

    if (maxLowMoodStreak >= 3) {
      concerns.push({
        type: 'low_mood_streak',
        severity: maxLowMoodStreak >= 7 ? 'high' : maxLowMoodStreak >= 5 ? 'medium' : 'low',
        description: `Extended period of low mood (${maxLowMoodStreak} consecutive low ratings)`,
        duration: maxLowMoodStreak,
      });
    }

    // Check for declining trends
    const recentTrend = trends.find(t => t.period === 'weekly');
    if (recentTrend && recentTrend.moodTrend === 'declining') {
      concerns.push({
        type: 'declining_trend',
        severity: recentTrend.volatility > 0.8 ? 'high' : 'medium',
        description: 'Mood has been consistently declining over the past week',
        duration: 7,
      });
    }

    return concerns;
  }

  // Helper methods
  private calculateVariance(values: number[]): number {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const squaredDiffs = values.map(value => Math.pow(value - mean, 2));
    return squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
  }

  private calculateCorrelation(x: number[], y: number[]): number {
    const n = x.length;
    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
    const sumXX = x.reduce((sum, xi) => sum + xi * xi, 0);
    const sumYY = y.reduce((sum, yi) => sum + yi * yi, 0);

    const numerator = n * sumXY - sumX * sumY;
    const denominator = Math.sqrt((n * sumXX - sumX * sumX) * (n * sumYY - sumY * sumY));

    return denominator === 0 ? 0 : numerator / denominator;
  }

  private groupByWeek(history: MoodEnergyEntry[]): Array<{
    week: string;
    entries: MoodEnergyEntry[];
    avgMood: number;
    avgEnergy: number;
  }> {
    const weekGroups: { [week: string]: MoodEnergyEntry[] } = {};

    history.forEach(entry => {
      const date = new Date(entry.timestamp);
      const week = this.getWeekKey(date);

      if (!weekGroups[week]) {
        weekGroups[week] = [];
      }
      weekGroups[week].push(entry);
    });

    return Object.entries(weekGroups).map(([week, entries]) => ({
      week,
      entries,
      avgMood: entries.reduce((sum, e) => sum + e.mood, 0) / entries.length,
      avgEnergy: entries.reduce((sum, e) => sum + e.energy, 0) / entries.length,
    }));
  }

  private groupByMonth(history: MoodEnergyEntry[]): Array<{
    month: string;
    entries: MoodEnergyEntry[];
    avgMood: number;
    avgEnergy: number;
  }> {
    const monthGroups: { [month: string]: MoodEnergyEntry[] } = {};

    history.forEach(entry => {
      const date = new Date(entry.timestamp);
      const month = `${date.getFullYear()}-${date.getMonth() + 1}`;

      if (!monthGroups[month]) {
        monthGroups[month] = [];
      }
      monthGroups[month].push(entry);
    });

    return Object.entries(monthGroups).map(([month, entries]) => ({
      month,
      entries,
      avgMood: entries.reduce((sum, e) => sum + e.mood, 0) / entries.length,
      avgEnergy: entries.reduce((sum, e) => sum + e.energy, 0) / entries.length,
    }));
  }

  private calculateTrend(
    timeGroups: Array<{ avgMood: number; avgEnergy: number }>,
    period: 'weekly' | 'monthly'
  ): MoodEnergyTrend {
    const moods = timeGroups.map(g => g.avgMood);
    const energies = timeGroups.map(g => g.avgEnergy);

    const moodSlope = this.calculateSlope(moods);
    const energySlope = this.calculateSlope(energies);

    const moodTrend = moodSlope > 0.1 ? 'improving' : moodSlope < -0.1 ? 'declining' : 'stable';
    const energyTrend = energySlope > 0.1 ? 'improving' : energySlope < -0.1 ? 'declining' : 'stable';

    const avgMood = moods.reduce((a, b) => a + b, 0) / moods.length;
    const avgEnergy = energies.reduce((a, b) => a + b, 0) / energies.length;

    const moodVolatility = this.calculateVariance(moods);
    const energyVolatility = this.calculateVariance(energies);
    const volatility = (moodVolatility + energyVolatility) / 2;

    return {
      period,
      startDate: new Date(Date.now() - (period === 'weekly' ? 7 : 30) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
      moodTrend,
      energyTrend,
      averageMood: Math.round(avgMood * 10) / 10,
      averageEnergy: Math.round(avgEnergy * 10) / 10,
      volatility: Math.round(volatility * 100) / 100,
    };
  }

  private calculateSlope(values: number[]): number {
    const n = values.length;
    const x = Array.from({ length: n }, (_, i) => i);
    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = values.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((sum, xi, i) => sum + xi * values[i], 0);
    const sumXX = x.reduce((sum, xi) => sum + xi * xi, 0);

    const numerator = n * sumXY - sumX * sumY;
    const denominator = n * sumXX - sumX * sumX;

    return denominator === 0 ? 0 : numerator / denominator;
  }

  private getWeekKey(date: Date): string {
    const year = date.getFullYear();
    const week = Math.ceil(date.getDate() / 7);
    const month = date.getMonth() + 1;
    return `${year}-${month}-W${week}`;
  }

  private calculateRecentTrend(entries: MoodEnergyEntry[]): 'improving' | 'declining' | 'stable' {
    if (entries.length < 3) return 'stable';

    const recent = entries.slice(0, 3);
    const older = entries.slice(3, 6);

    if (older.length === 0) return 'stable';

    const recentAvg = recent.reduce((sum, e) => sum + e.mood + e.energy, 0) / (recent.length * 2);
    const olderAvg = older.reduce((sum, e) => sum + e.mood + e.energy, 0) / (older.length * 2);

    const diff = recentAvg - olderAvg;

    if (diff > 0.3) return 'improving';
    if (diff < -0.3) return 'declining';
    return 'stable';
  }

  private assessTimeOptimalness(
    current: MoodEnergyEntry,
    patterns: MoodEnergyPattern[]
  ): 'optimal' | 'suboptimal' | 'unknown' {
    if (patterns.length === 0) return 'unknown';

    const currentHour = new Date(current.timestamp).getHours();
    let currentTimeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';

    if (currentHour >= 6 && currentHour < 12) currentTimeOfDay = 'morning';
    else if (currentHour >= 12 && currentHour < 17) currentTimeOfDay = 'afternoon';
    else if (currentHour >= 17 && currentHour < 21) currentTimeOfDay = 'evening';
    else currentTimeOfDay = 'night';

    const currentPattern = patterns.find(p => p.timeOfDay === currentTimeOfDay);
    if (!currentPattern) return 'unknown';

    const allPatterns = patterns.sort((a, b) =>
      (b.averageMood + b.averageEnergy) - (a.averageMood + a.averageEnergy)
    );

    const currentRank = allPatterns.findIndex(p => p.timeOfDay === currentTimeOfDay);

    return currentRank <= 1 ? 'optimal' : 'suboptimal';
  }

  private generateContextualSuggestions(
    current: MoodEnergyEntry,
    trend: 'improving' | 'declining' | 'stable',
    timeOptimalness: 'optimal' | 'suboptimal' | 'unknown'
  ): string[] {
    const suggestions: string[] = [];

    if (current.mood <= 2) {
      suggestions.push('Consider a quick mood boost: step outside, listen to music, or reach out to a friend');
    }

    if (current.energy <= 2) {
      suggestions.push('Low energy detected - try breaking tasks into smaller pieces or taking a short break');
    }

    if (trend === 'declining') {
      suggestions.push('Your mood/energy has been declining recently - consider what might be helpful today');
    }

    if (timeOptimalness === 'suboptimal') {
      suggestions.push('This isn\'t typically your peak time - consider gentler tasks or self-care');
    }

    if (current.mood >= 4 && current.energy >= 4) {
      suggestions.push('Great mood and energy! This might be a good time for challenging or important tasks');
    }

    return suggestions.slice(0, 3);
  }
}