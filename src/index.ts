import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { DatabaseService } from './services/database';
import { BedrockAgentService } from './services/bedrock-agent';
import { RoutineManagerService } from './services/routine-manager';
import { AdaptiveSchedulerService } from './services/adaptive-scheduler';
import { NotificationService } from './services/notification';
import { MoodEnergyTrackerService } from './services/mood-energy-tracker';
import { CrisisInterventionService } from './services/crisis-intervention';

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? ['https://your-frontend-domain.com']
    : ['http://localhost:3000'],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Initialize services
const dbService = new DatabaseService();
const bedrockAgent = new BedrockAgentService();
const routineManager = new RoutineManagerService();
const scheduler = new AdaptiveSchedulerService();
const notificationService = new NotificationService();
const moodTracker = new MoodEnergyTrackerService();
const crisisService = new CrisisInterventionService();

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'ADHD Self-Care Assistant API',
    version: '1.0.0'
  });
});

// API Routes

// Agent/Chat endpoint
app.post('/agent', async (req, res) => {
  try {
    const { userId, message, context } = req.body;

    if (!userId || !message) {
      return res.status(400).json({
        error: 'Missing required fields: userId, message'
      });
    }

    // Get user profile
    const user = await dbService.getUser(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Build interaction context
    const interactionContext = {
      currentMood: context?.mood,
      currentEnergy: context?.energy,
      recentRoutines: context?.recentRoutines || [],
      timeOfDay: new Date().toLocaleTimeString('en-US', {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit'
      }),
      dayOfWeek: new Date().getDay(),
      isWeekend: [0, 6].includes(new Date().getDay()),
      location: context?.location || 'unknown',
    };

    // Check for crisis indicators first
    const crisisAssessment = await crisisService.assessCrisisLevel(message, user, context);

    if (crisisAssessment.level >= 3) {
      const crisisResponse = await crisisService.respondToCrisis(
        user,
        message,
        crisisAssessment,
        context
      );

      return res.json({
        message: crisisResponse.immediateMessage,
        suggestions: [
          {
            type: 'professional_help',
            content: 'Crisis resources are available if you need immediate support',
            actionable: true,
            priority: 1
          }
        ],
        escalationRequired: true,
        resources: crisisResponse.resources,
        timestamp: Date.now()
      });
    }

    // Process normal interaction through Bedrock agent
    const agentResponse = await bedrockAgent.processUserInteraction(
      user,
      message,
      interactionContext
    );

    // Record the interaction
    await dbService.recordInteraction({
      userId,
      timestamp: Date.now(),
      type: 'general_chat',
      content: {
        message,
        metadata: context,
      },
      context: interactionContext,
      agentResponse,
    });

    res.json({
      message: agentResponse.message,
      suggestions: agentResponse.suggestions || [],
      routineAdjustments: agentResponse.routineAdjustments || [],
      escalationRequired: agentResponse.escalationRequired || false,
      followUpIn: agentResponse.followUpIn,
      timestamp: Date.now(),
    });

  } catch (error) {
    console.error('Error in agent endpoint:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'I\'m having trouble processing your request right now. Please try again in a moment.',
    });
  }
});

// User endpoints
app.get('/users/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await dbService.getUser(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Error getting user:', error);
    res.status(500).json({ error: 'Failed to get user' });
  }
});

app.post('/users', async (req, res) => {
  try {
    const userData = {
      ...req.body,
      userId: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await dbService.createUser(userData);
    res.status(201).json(userData);
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

app.put('/users/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    await dbService.updateUser(userId, req.body);

    const updatedUser = await dbService.getUser(userId);
    res.json(updatedUser);
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// Routine endpoints
app.get('/routines/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const routines = await routineManager.getUserRoutines(userId);

    // Get improvement suggestions
    const user = await dbService.getUser(userId);
    const suggestions = user ? await Promise.all(
      routines.map(async (routine) => {
        const improvements = await routineManager.suggestRoutineImprovements(
          routine,
          user,
          [] // Would pass actual completion data here
        );
        return {
          routineId: routine.routineId,
          suggestions: improvements,
        };
      })
    ) : [];

    res.json({
      routines,
      suggestions,
      userProfile: user ? {
        primaryChallenges: user.adhdProfile.primaryChallenges,
        energyPatterns: user.adhdProfile.energyPatterns,
      } : null,
    });
  } catch (error) {
    console.error('Error getting routines:', error);
    res.status(500).json({ error: 'Failed to get routines' });
  }
});

app.post('/routines', async (req, res) => {
  try {
    const routine = await routineManager.createRoutine(req.body.userId, req.body);
    res.status(201).json({ routine });
  } catch (error) {
    console.error('Error creating routine:', error);
    res.status(500).json({ error: 'Failed to create routine' });
  }
});

app.put('/routines', async (req, res) => {
  try {
    const { userId, routineId, updates } = req.body;
    await routineManager.updateRoutine(userId, routineId, updates);
    res.json({ message: 'Routine updated successfully' });
  } catch (error) {
    console.error('Error updating routine:', error);
    res.status(500).json({ error: 'Failed to update routine' });
  }
});

app.delete('/routines', async (req, res) => {
  try {
    const { userId, routineId } = req.body;
    await routineManager.updateRoutine(userId, routineId, { isActive: false });
    res.json({ message: 'Routine deactivated successfully' });
  } catch (error) {
    console.error('Error deleting routine:', error);
    res.status(500).json({ error: 'Failed to delete routine' });
  }
});

// Mood and energy tracking
app.post('/mood-energy', async (req, res) => {
  try {
    await moodTracker.recordMoodEnergy(req.body);
    res.json({ message: 'Mood and energy recorded successfully' });
  } catch (error) {
    console.error('Error recording mood/energy:', error);
    res.status(500).json({ error: 'Failed to record mood and energy' });
  }
});

app.get('/mood-energy/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const days = parseInt(req.query.days as string) || 30;

    const history = await moodTracker.getMoodEnergyHistory(userId, days);
    const insights = await moodTracker.analyzeMoodEnergyPatterns(userId);

    res.json({ history, insights });
  } catch (error) {
    console.error('Error getting mood/energy data:', error);
    res.status(500).json({ error: 'Failed to get mood and energy data' });
  }
});

// Analytics endpoints (mock data for demo)
app.get('/analytics/dashboard/:userId', async (req, res) => {
  try {
    // Mock dashboard stats
    res.json({
      completedToday: Math.floor(Math.random() * 5) + 1,
      totalRoutines: Math.floor(Math.random() * 3) + 4,
      currentStreak: Math.floor(Math.random() * 10) + 3,
      weeklyProgress: Math.random() * 0.4 + 0.6, // 60-100%
    });
  } catch (error) {
    console.error('Error getting dashboard stats:', error);
    res.status(500).json({ error: 'Failed to get dashboard stats' });
  }
});

app.get('/analytics/progress/:userId', async (req, res) => {
  try {
    const days = parseInt(req.query.days as string) || 30;

    // Generate mock progress data
    const data = [];
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - (days * 24 * 60 * 60 * 1000));

    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      data.push({
        date: d.toISOString().split('T')[0],
        completed: Math.floor(Math.random() * 5) + 1,
        total: Math.floor(Math.random() * 3) + 4,
        mood: Math.floor(Math.random() * 3) + 3,
        energy: Math.floor(Math.random() * 3) + 3,
      });
    }

    res.json(data);
  } catch (error) {
    console.error('Error getting progress data:', error);
    res.status(500).json({ error: 'Failed to get progress data' });
  }
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: 'Something went wrong on our end. Please try again later.',
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Not found',
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
});

// Start server
app.listen(port, () => {
  console.log(`🌟 ADHD Self-Care Assistant API running on port ${port}`);
  console.log(`📊 Health check: http://localhost:${port}/health`);
  console.log(`💬 Agent endpoint: http://localhost:${port}/agent`);
  console.log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
});

export default app;