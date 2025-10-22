import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  LinearProgress,
  Button,
  Chip,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  CheckCircle,
  Schedule,
  TrendingUp,
  Mood,
  Battery3Bar as Energy,
  Add,
  PlayArrow,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useUser } from '../../contexts/UserContext';
import { useNotification } from '../../contexts/NotificationContext';
import { analyticsService } from '../../services/api';

interface DashboardStats {
  completedToday: number;
  totalRoutines: number;
  currentStreak: number;
  weeklyProgress: number;
}

const Dashboard: React.FC = () => {
  const { user } = useUser();
  const { showNotification } = useNotification();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentMood, setCurrentMood] = useState<number>(3);
  const [currentEnergy, setCurrentEnergy] = useState<number>(3);

  useEffect(() => {
    const loadDashboardData = async () => {
      if (!user) return;

      try {
        setLoading(true);
        const dashboardStats = await analyticsService.getDashboardStats(user.userId);
        setStats(dashboardStats);
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
        showNotification('Failed to load dashboard data', 'error');
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, [user, showNotification]);

  const handleQuickMoodCheck = (mood: number) => {
    setCurrentMood(mood);
    showNotification('Mood recorded! Thanks for checking in.', 'success');
  };

  const handleQuickEnergyCheck = (energy: number) => {
    setCurrentEnergy(energy);
    showNotification('Energy level recorded!', 'success');
  };

  const getMoodEmoji = (mood: number) => {
    const emojis = ['😢', '😔', '😐', '😊', '😄'];
    return emojis[mood - 1] || '😐';
  };

  const getEnergyEmoji = (energy: number) => {
    const emojis = ['😴', '😪', '😌', '⚡', '🔥'];
    return emojis[energy - 1] || '😌';
  };

  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '50vh',
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Typography variant="h4" sx={{ mb: 3, fontWeight: 700, color: '#1e293b' }}>
          Your Self-Care Dashboard
        </Typography>

        {/* Quick Check-in Card */}
        <Card sx={{ mb: 3, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              Quick Check-in
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <Box sx={{ mb: 2 }}>
                  <Typography variant="body2" sx={{ mb: 1, opacity: 0.9 }}>
                    How's your mood? {getMoodEmoji(currentMood)}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    {[1, 2, 3, 4, 5].map((mood) => (
                      <Button
                        key={mood}
                        variant={currentMood === mood ? 'contained' : 'outlined'}
                        size="small"
                        onClick={() => handleQuickMoodCheck(mood)}
                        sx={{
                          minWidth: '40px',
                          color: 'white',
                          borderColor: 'rgba(255, 255, 255, 0.5)',
                          '&:hover': {
                            backgroundColor: 'rgba(255, 255, 255, 0.1)',
                          },
                        }}
                      >
                        {mood}
                      </Button>
                    ))}
                  </Box>
                </Box>
              </Grid>
              <Grid item xs={12} md={6}>
                <Box>
                  <Typography variant="body2" sx={{ mb: 1, opacity: 0.9 }}>
                    Energy level? {getEnergyEmoji(currentEnergy)}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    {[1, 2, 3, 4, 5].map((energy) => (
                      <Button
                        key={energy}
                        variant={currentEnergy === energy ? 'contained' : 'outlined'}
                        size="small"
                        onClick={() => handleQuickEnergyCheck(energy)}
                        sx={{
                          minWidth: '40px',
                          color: 'white',
                          borderColor: 'rgba(255, 255, 255, 0.5)',
                          '&:hover': {
                            backgroundColor: 'rgba(255, 255, 255, 0.1)',
                          },
                        }}
                      >
                        {energy}
                      </Button>
                    ))}
                  </Box>
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Stats Grid */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <motion.div
              whileHover={{ scale: 1.02 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              <Card sx={{ height: '100%' }}>
                <CardContent sx={{ textAlign: 'center' }}>
                  <CheckCircle sx={{ fontSize: 40, color: '#10b981', mb: 1 }} />
                  <Typography variant="h4" sx={{ fontWeight: 700, color: '#10b981' }}>
                    {stats?.completedToday || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Completed Today
                  </Typography>
                </CardContent>
              </Card>
            </motion.div>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <motion.div
              whileHover={{ scale: 1.02 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              <Card sx={{ height: '100%' }}>
                <CardContent sx={{ textAlign: 'center' }}>
                  <Schedule sx={{ fontSize: 40, color: '#6366f1', mb: 1 }} />
                  <Typography variant="h4" sx={{ fontWeight: 700, color: '#6366f1' }}>
                    {stats?.totalRoutines || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Active Routines
                  </Typography>
                </CardContent>
              </Card>
            </motion.div>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <motion.div
              whileHover={{ scale: 1.02 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              <Card sx={{ height: '100%' }}>
                <CardContent sx={{ textAlign: 'center' }}>
                  <TrendingUp sx={{ fontSize: 40, color: '#f59e0b', mb: 1 }} />
                  <Typography variant="h4" sx={{ fontWeight: 700, color: '#f59e0b' }}>
                    {stats?.currentStreak || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Day Streak
                  </Typography>
                </CardContent>
              </Card>
            </motion.div>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <motion.div
              whileHover={{ scale: 1.02 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              <Card sx={{ height: '100%' }}>
                <CardContent sx={{ textAlign: 'center' }}>
                  <Box sx={{ position: 'relative', display: 'inline-flex', mb: 1 }}>
                    <CircularProgress
                      variant="determinate"
                      value={(stats?.weeklyProgress || 0) * 100}
                      size={50}
                      thickness={4}
                      sx={{ color: '#ef4444' }}
                    />
                    <Box
                      sx={{
                        top: 0,
                        left: 0,
                        bottom: 0,
                        right: 0,
                        position: 'absolute',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Typography variant="caption" sx={{ fontWeight: 600 }}>
                        {Math.round((stats?.weeklyProgress || 0) * 100)}%
                      </Typography>
                    </Box>
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    Weekly Progress
                  </Typography>
                </CardContent>
              </Card>
            </motion.div>
          </Grid>
        </Grid>

        {/* Today's Routines */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Today's Routines
              </Typography>
              <Button
                variant="outlined"
                size="small"
                startIcon={<Add />}
                onClick={() => showNotification('Redirecting to routines...', 'info')}
              >
                Add Routine
              </Button>
            </Box>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {/* Mock routine items */}
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  p: 2,
                  border: '1px solid #e2e8f0',
                  borderRadius: 2,
                  backgroundColor: '#f8fafc',
                }}
              >
                <CheckCircle sx={{ color: '#10b981', mr: 2 }} />
                <Box sx={{ flexGrow: 1 }}>
                  <Typography variant="body1" sx={{ fontWeight: 500 }}>
                    Morning Hygiene Routine
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Completed at 8:30 AM
                  </Typography>
                </Box>
                <Chip label="Completed" color="success" size="small" />
              </Box>

              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  p: 2,
                  border: '1px solid #e2e8f0',
                  borderRadius: 2,
                }}
              >
                <Schedule sx={{ color: '#6366f1', mr: 2 }} />
                <Box sx={{ flexGrow: 1 }}>
                  <Typography variant="body1" sx={{ fontWeight: 500 }}>
                    Afternoon Medication
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Scheduled for 2:00 PM
                  </Typography>
                </Box>
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<PlayArrow />}
                  onClick={() => showNotification('Starting routine...', 'info')}
                >
                  Start
                </Button>
              </Box>

              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  p: 2,
                  border: '1px solid #e2e8f0',
                  borderRadius: 2,
                }}
              >
                <Schedule sx={{ color: '#64748b', mr: 2 }} />
                <Box sx={{ flexGrow: 1 }}>
                  <Typography variant="body1" sx={{ fontWeight: 500 }}>
                    Evening Wind-down
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Scheduled for 9:00 PM
                  </Typography>
                </Box>
                <Chip label="Upcoming" variant="outlined" size="small" />
              </Box>
            </Box>
          </CardContent>
        </Card>

        {/* Motivational Message */}
        <Alert
          severity="info"
          sx={{
            backgroundColor: '#e0f2fe',
            border: '1px solid #81d4fa',
            '& .MuiAlert-icon': {
              color: '#0277bd',
            },
          }}
        >
          <Typography variant="body2">
            <strong>Remember:</strong> You're doing great! Small steps every day lead to big changes.
            It's okay to have off days - what matters is getting back on track. 💙
          </Typography>
        </Alert>
      </motion.div>
    </Box>
  );
};

export default Dashboard;