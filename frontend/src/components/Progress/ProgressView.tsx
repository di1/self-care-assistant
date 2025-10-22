import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Chip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Paper,
  CircularProgress,
  Alert,
} from '@mui/material';
import {
  TrendingUp,
  TrendingDown,
  TrendingFlat,
  Mood,
  Battery3Bar,
  CheckCircle,
  Schedule,
} from '@mui/icons-material';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { motion } from 'framer-motion';
import { useUser } from '../../contexts/UserContext';
import { useNotification } from '../../contexts/NotificationContext';
import { analyticsService } from '../../services/api';

interface ProgressData {
  date: string;
  completed: number;
  total: number;
  mood?: number;
  energy?: number;
}

const ProgressView: React.FC = () => {
  const { user } = useUser();
  const { showNotification } = useNotification();
  const [progressData, setProgressData] = useState<ProgressData[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<7 | 14 | 30 | 90>(30);

  useEffect(() => {
    loadProgressData();
  }, [user, timeRange]);

  const loadProgressData = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const data = await analyticsService.getProgressData(user.userId, timeRange);
      setProgressData(data);
    } catch (error) {
      console.error('Failed to load progress data:', error);
      showNotification('Failed to load progress data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = () => {
    if (progressData.length === 0) return null;

    const totalCompleted = progressData.reduce((sum, day) => sum + day.completed, 0);
    const totalPossible = progressData.reduce((sum, day) => sum + day.total, 0);
    const completionRate = totalPossible > 0 ? (totalCompleted / totalPossible) * 100 : 0;

    const recentDays = progressData.slice(-7);
    const olderDays = progressData.slice(-14, -7);

    const recentAvg = recentDays.length > 0
      ? recentDays.reduce((sum, day) => sum + (day.completed / day.total), 0) / recentDays.length
      : 0;
    const olderAvg = olderDays.length > 0
      ? olderDays.reduce((sum, day) => sum + (day.completed / day.total), 0) / olderDays.length
      : 0;

    const trend = recentAvg > olderAvg + 0.05 ? 'improving' :
                  recentAvg < olderAvg - 0.05 ? 'declining' : 'stable';

    const avgMood = progressData.filter(d => d.mood).reduce((sum, d) => sum + d.mood!, 0) /
                    progressData.filter(d => d.mood).length || 0;
    const avgEnergy = progressData.filter(d => d.energy).reduce((sum, d) => sum + d.energy!, 0) /
                      progressData.filter(d => d.energy).length || 0;

    return {
      completionRate: Math.round(completionRate),
      totalCompleted,
      totalPossible,
      trend,
      avgMood: Math.round(avgMood * 10) / 10,
      avgEnergy: Math.round(avgEnergy * 10) / 10,
    };
  };

  const stats = calculateStats();

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving':
        return <TrendingUp sx={{ color: '#10b981' }} />;
      case 'declining':
        return <TrendingDown sx={{ color: '#ef4444' }} />;
      default:
        return <TrendingFlat sx={{ color: '#6b7280' }} />;
    }
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'improving':
        return '#10b981';
      case 'declining':
        return '#ef4444';
      default:
        return '#6b7280';
    }
  };

  const getMoodColor = (mood: number) => {
    if (mood >= 4) return '#10b981';
    if (mood >= 3) return '#f59e0b';
    return '#ef4444';
  };

  const getEnergyColor = (energy: number) => {
    if (energy >= 4) return '#10b981';
    if (energy >= 3) return '#f59e0b';
    return '#ef4444';
  };

  // Prepare chart data
  const chartData = progressData.map(day => ({
    ...day,
    completionRate: day.total > 0 ? Math.round((day.completed / day.total) * 100) : 0,
    dateShort: new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  }));

  // Category breakdown (mock data)
  const categoryData = [
    { name: 'Morning Routines', value: 85, color: '#f59e0b' },
    { name: 'Hygiene', value: 92, color: '#10b981' },
    { name: 'Medication', value: 98, color: '#8b5cf6' },
    { name: 'Exercise', value: 65, color: '#f97316' },
    { name: 'Evening Routines', value: 78, color: '#6366f1' },
  ];

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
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
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h4" sx={{ fontWeight: 700, color: '#1e293b' }}>
            Your Progress & Patterns
          </Typography>
          <FormControl sx={{ minWidth: 120 }}>
            <InputLabel>Time Range</InputLabel>
            <Select
              value={timeRange}
              label="Time Range"
              onChange={(e) => setTimeRange(e.target.value as 7 | 14 | 30 | 90)}
            >
              <MenuItem value={7}>Last 7 days</MenuItem>
              <MenuItem value={14}>Last 2 weeks</MenuItem>
              <MenuItem value={30}>Last month</MenuItem>
              <MenuItem value={90}>Last 3 months</MenuItem>
            </Select>
          </FormControl>
        </Box>

        {/* Stats Cards */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <motion.div whileHover={{ scale: 1.02 }}>
              <Card>
                <CardContent sx={{ textAlign: 'center' }}>
                  <CheckCircle sx={{ fontSize: 40, color: '#10b981', mb: 1 }} />
                  <Typography variant="h4" sx={{ fontWeight: 700, color: '#10b981' }}>
                    {stats?.completionRate || 0}%
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Completion Rate
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {stats?.totalCompleted || 0} of {stats?.totalPossible || 0} tasks
                  </Typography>
                </CardContent>
              </Card>
            </motion.div>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <motion.div whileHover={{ scale: 1.02 }}>
              <Card>
                <CardContent sx={{ textAlign: 'center' }}>
                  {getTrendIcon(stats?.trend || 'stable')}
                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 600, color: getTrendColor(stats?.trend || 'stable'), mt: 1 }}
                  >
                    {stats?.trend || 'Stable'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Recent Trend
                  </Typography>
                </CardContent>
              </Card>
            </motion.div>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <motion.div whileHover={{ scale: 1.02 }}>
              <Card>
                <CardContent sx={{ textAlign: 'center' }}>
                  <Mood sx={{ fontSize: 40, color: getMoodColor(stats?.avgMood || 3), mb: 1 }} />
                  <Typography
                    variant="h4"
                    sx={{ fontWeight: 700, color: getMoodColor(stats?.avgMood || 3) }}
                  >
                    {stats?.avgMood || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Average Mood
                  </Typography>
                </CardContent>
              </Card>
            </motion.div>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <motion.div whileHover={{ scale: 1.02 }}>
              <Card>
                <CardContent sx={{ textAlign: 'center' }}>
                  <Battery3Bar sx={{ fontSize: 40, color: getEnergyColor(stats?.avgEnergy || 3), mb: 1 }} />
                  <Typography
                    variant="h4"
                    sx={{ fontWeight: 700, color: getEnergyColor(stats?.avgEnergy || 3) }}
                  >
                    {stats?.avgEnergy || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Average Energy
                  </Typography>
                </CardContent>
              </Card>
            </motion.div>
          </Grid>
        </Grid>

        {/* Charts */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          {/* Completion Rate Trend */}
          <Grid item xs={12} lg={8}>
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                  Daily Completion Rate
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="dateShort" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip
                      formatter={(value: number) => [`${value}%`, 'Completion Rate']}
                      labelFormatter={(label) => `Date: ${label}`}
                    />
                    <Line
                      type="monotone"
                      dataKey="completionRate"
                      stroke="#6366f1"
                      strokeWidth={3}
                      dot={{ fill: '#6366f1', r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>

          {/* Category Breakdown */}
          <Grid item xs={12} lg={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                  Routine Categories
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => [`${value}%`, 'Completion']} />
                  </PieChart>
                </ResponsiveContainer>
                <Box sx={{ mt: 2 }}>
                  {categoryData.map((category, index) => (
                    <Box key={index} sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                      <Box
                        sx={{
                          width: 12,
                          height: 12,
                          backgroundColor: category.color,
                          borderRadius: '50%',
                          mr: 1,
                        }}
                      />
                      <Typography variant="body2" sx={{ flexGrow: 1 }}>
                        {category.name}
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {category.value}%
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Mood and Energy Trends */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                  Mood & Energy Patterns
                </Typography>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="dateShort" />
                    <YAxis domain={[1, 5]} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="mood"
                      stroke="#ec4899"
                      strokeWidth={2}
                      name="Mood"
                    />
                    <Line
                      type="monotone"
                      dataKey="energy"
                      stroke="#f59e0b"
                      strokeWidth={2}
                      name="Energy"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Insights and Recommendations */}
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                  📊 Insights
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {stats?.trend === 'improving' && (
                    <Alert severity="success">
                      <Typography variant="body2">
                        <strong>Great progress!</strong> Your routine completion rate has been improving over the past week.
                      </Typography>
                    </Alert>
                  )}

                  {stats?.avgMood && stats.avgMood >= 4 && (
                    <Alert severity="info">
                      <Typography variant="body2">
                        <strong>Positive mood trend!</strong> Your average mood has been consistently good.
                      </Typography>
                    </Alert>
                  )}

                  {stats?.avgEnergy && stats.avgEnergy <= 2.5 && (
                    <Alert severity="warning">
                      <Typography variant="body2">
                        <strong>Low energy pattern detected.</strong> Consider adjusting your sleep schedule or routine timing.
                      </Typography>
                    </Alert>
                  )}

                  {stats?.completionRate && stats.completionRate >= 80 && (
                    <Alert severity="success">
                      <Typography variant="body2">
                        <strong>Excellent consistency!</strong> You're completing most of your routines regularly.
                      </Typography>
                    </Alert>
                  )}
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                  💡 Recommendations
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <Typography variant="body2">
                    • Your morning routines show the highest completion rate - consider scheduling important tasks then
                  </Typography>
                  <Typography variant="body2">
                    • Energy levels tend to dip in the afternoon - try shorter, optional tasks during this time
                  </Typography>
                  <Typography variant="body2">
                    • Your mood correlates strongly with routine completion - prioritize mood-boosting activities
                  </Typography>
                  <Typography variant="body2">
                    • Consider breaking down exercise routines into smaller, more manageable segments
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </motion.div>
    </Box>
  );
};

export default ProgressView;