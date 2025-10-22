import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  Grid,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  Switch,
  FormControlLabel,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  PlayArrow,
  Pause,
  Schedule,
  CheckCircle,
  Warning,
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import { useUser } from '../../contexts/UserContext';
import { useNotification } from '../../contexts/NotificationContext';
import { routineService } from '../../services/api';
import { Routine, RoutineCategory } from '../../types';

const RoutineManager: React.FC = () => {
  const { user } = useUser();
  const { showNotification } = useNotification();
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState<Routine | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'morning' as RoutineCategory,
    tasks: [{ name: '', estimatedDuration: 5, priority: 2 as 1 | 2 | 3, isOptional: false }],
    scheduleType: 'flexible' as 'fixed' | 'flexible' | 'adaptive',
    fixedTime: '08:00',
    flexibleStart: '07:00',
    flexibleEnd: '10:00',
    frequency: 'daily' as 'daily' | 'weekly',
    daysOfWeek: [] as number[],
    isActive: true,
  });

  useEffect(() => {
    loadRoutines();
  }, [user]);

  const loadRoutines = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const response = await routineService.getUserRoutines(user.userId);
      setRoutines(response.routines);
    } catch (error) {
      console.error('Failed to load routines:', error);
      showNotification('Failed to load routines', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRoutine = async () => {
    if (!user) return;

    try {
      const routineData = {
        userId: user.userId,
        name: formData.name,
        description: formData.description,
        category: formData.category,
        tasks: formData.tasks.map((task, index) => ({
          ...task,
          taskId: `task-${index}`,
        })),
        schedule: {
          type: formData.scheduleType,
          fixedTime: formData.scheduleType === 'fixed' ? formData.fixedTime : undefined,
          flexibleWindow: formData.scheduleType === 'flexible' ? {
            start: formData.flexibleStart,
            end: formData.flexibleEnd,
          } : undefined,
          frequency: {
            type: formData.frequency,
          },
          daysOfWeek: formData.daysOfWeek.length > 0 ? formData.daysOfWeek : undefined,
        },
        adaptiveSettings: {
          learnFromSkips: true,
          adjustForMood: true,
          adjustForEnergy: true,
          breakDownWhenOverwhelmed: true,
          allowFlexibleOrdering: true,
          maxRescheduleAttempts: 3,
        },
        isActive: formData.isActive,
      };

      await routineService.createRoutine(routineData);
      showNotification('Routine created successfully!', 'success');
      setCreateDialogOpen(false);
      resetForm();
      loadRoutines();
    } catch (error) {
      console.error('Failed to create routine:', error);
      showNotification('Failed to create routine', 'error');
    }
  };

  const handleDeleteRoutine = async (routineId: string) => {
    if (!user) return;

    try {
      await routineService.deleteRoutine(user.userId, routineId);
      showNotification('Routine deleted successfully', 'success');
      loadRoutines();
    } catch (error) {
      console.error('Failed to delete routine:', error);
      showNotification('Failed to delete routine', 'error');
    }
  };

  const handleToggleRoutine = async (routine: Routine) => {
    if (!user) return;

    try {
      await routineService.updateRoutine(user.userId, routine.routineId, {
        isActive: !routine.isActive,
      });
      showNotification(
        `Routine ${!routine.isActive ? 'activated' : 'deactivated'}`,
        'success'
      );
      loadRoutines();
    } catch (error) {
      console.error('Failed to toggle routine:', error);
      showNotification('Failed to update routine', 'error');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      category: 'morning',
      tasks: [{ name: '', estimatedDuration: 5, priority: 2, isOptional: false }],
      scheduleType: 'flexible',
      fixedTime: '08:00',
      flexibleStart: '07:00',
      flexibleEnd: '10:00',
      frequency: 'daily',
      daysOfWeek: [],
      isActive: true,
    });
  };

  const addTask = () => {
    setFormData(prev => ({
      ...prev,
      tasks: [...prev.tasks, { name: '', estimatedDuration: 5, priority: 2, isOptional: false }],
    }));
  };

  const removeTask = (index: number) => {
    setFormData(prev => ({
      ...prev,
      tasks: prev.tasks.filter((_, i) => i !== index),
    }));
  };

  const updateTask = (index: number, field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      tasks: prev.tasks.map((task, i) =>
        i === index ? { ...task, [field]: value } : task
      ),
    }));
  };

  const getCategoryColor = (category: RoutineCategory) => {
    const colors = {
      morning: '#f59e0b',
      evening: '#6366f1',
      hygiene: '#10b981',
      nutrition: '#ef4444',
      exercise: '#f97316',
      medication: '#8b5cf6',
      mental_health: '#ec4899',
      work_preparation: '#06b6d4',
      wind_down: '#84cc16',
    };
    return colors[category] || '#64748b';
  };

  const getCategoryIcon = (category: RoutineCategory) => {
    switch (category) {
      case 'morning':
        return '🌅';
      case 'evening':
        return '🌇';
      case 'hygiene':
        return '🧼';
      case 'nutrition':
        return '🥗';
      case 'exercise':
        return '💪';
      case 'medication':
        return '💊';
      case 'mental_health':
        return '🧠';
      case 'work_preparation':
        return '💼';
      case 'wind_down':
        return '😴';
      default:
        return '📋';
    }
  };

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
            Your Self-Care Routines
          </Typography>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setCreateDialogOpen(true)}
            sx={{ borderRadius: 2 }}
          >
            Create Routine
          </Button>
        </Box>

        {routines.length === 0 ? (
          <Card sx={{ textAlign: 'center', py: 6 }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2, color: '#64748b' }}>
                No routines yet
              </Typography>
              <Typography variant="body2" sx={{ mb: 3, color: '#64748b' }}>
                Create your first self-care routine to get started!
              </Typography>
              <Button
                variant="contained"
                startIcon={<Add />}
                onClick={() => setCreateDialogOpen(true)}
              >
                Create Your First Routine
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Grid container spacing={3}>
            <AnimatePresence>
              {routines.map((routine) => (
                <Grid item xs={12} md={6} lg={4} key={routine.routineId}>
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    whileHover={{ scale: 1.02 }}
                    transition={{ type: "spring", stiffness: 300 }}
                  >
                    <Card
                      sx={{
                        height: '100%',
                        opacity: routine.isActive ? 1 : 0.6,
                        border: routine.isActive ? '2px solid transparent' : '2px solid #e2e8f0',
                      }}
                    >
                      <CardContent>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                          <Box>
                            <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                              {getCategoryIcon(routine.category)} {routine.name}
                            </Typography>
                            <Chip
                              label={routine.category.replace('_', ' ')}
                              size="small"
                              sx={{
                                backgroundColor: getCategoryColor(routine.category),
                                color: 'white',
                                fontWeight: 500,
                              }}
                            />
                          </Box>
                          <Box>
                            <IconButton
                              size="small"
                              onClick={() => setEditingRoutine(routine)}
                            >
                              <Edit />
                            </IconButton>
                            <IconButton
                              size="small"
                              onClick={() => handleDeleteRoutine(routine.routineId)}
                              color="error"
                            >
                              <Delete />
                            </IconButton>
                          </Box>
                        </Box>

                        <Typography variant="body2" sx={{ mb: 2, color: '#64748b' }}>
                          {routine.description}
                        </Typography>

                        <Box sx={{ mb: 2 }}>
                          <Typography variant="caption" sx={{ fontWeight: 500, color: '#64748b' }}>
                            Tasks ({routine.tasks.length}):
                          </Typography>
                          <Box sx={{ mt: 1 }}>
                            {routine.tasks.slice(0, 3).map((task) => (
                              <Typography key={task.taskId} variant="body2" sx={{ fontSize: '0.875rem' }}>
                                • {task.name} ({task.estimatedDuration}min)
                              </Typography>
                            ))}
                            {routine.tasks.length > 3 && (
                              <Typography variant="body2" sx={{ color: '#64748b', fontStyle: 'italic' }}>
                                +{routine.tasks.length - 3} more tasks
                              </Typography>
                            )}
                          </Box>
                        </Box>

                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Box sx={{ display: 'flex', gap: 1 }}>
                            {routine.isActive ? (
                              <Button
                                variant="contained"
                                size="small"
                                startIcon={<PlayArrow />}
                                onClick={() => showNotification('Starting routine...', 'info')}
                              >
                                Start
                              </Button>
                            ) : (
                              <Button
                                variant="outlined"
                                size="small"
                                onClick={() => handleToggleRoutine(routine)}
                              >
                                Activate
                              </Button>
                            )}
                          </Box>

                          <FormControlLabel
                            control={
                              <Switch
                                checked={routine.isActive}
                                onChange={() => handleToggleRoutine(routine)}
                                size="small"
                              />
                            }
                            label=""
                            sx={{ m: 0 }}
                          />
                        </Box>

                        <Box sx={{ mt: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Typography variant="caption" sx={{ color: '#64748b' }}>
                            {routine.schedule.type === 'fixed' && `Fixed: ${routine.schedule.fixedTime}`}
                            {routine.schedule.type === 'flexible' &&
                              `Flexible: ${routine.schedule.flexibleWindow?.start} - ${routine.schedule.flexibleWindow?.end}`}
                            {routine.schedule.type === 'adaptive' && 'Adaptive timing'}
                          </Typography>
                          {routine.isActive && (
                            <Chip label="Active" color="success" size="small" />
                          )}
                        </Box>
                      </CardContent>
                    </Card>
                  </motion.div>
                </Grid>
              ))}
            </AnimatePresence>
          </Grid>
        )}

        {/* Create/Edit Routine Dialog */}
        <Dialog
          open={createDialogOpen || editingRoutine !== null}
          onClose={() => {
            setCreateDialogOpen(false);
            setEditingRoutine(null);
            resetForm();
          }}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>
            {editingRoutine ? 'Edit Routine' : 'Create New Routine'}
          </DialogTitle>
          <DialogContent>
            <Box sx={{ pt: 1 }}>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Routine Name"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g., Morning Self-Care"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Category</InputLabel>
                    <Select
                      value={formData.category}
                      label="Category"
                      onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value as RoutineCategory }))}
                    >
                      <MenuItem value="morning">🌅 Morning</MenuItem>
                      <MenuItem value="evening">🌇 Evening</MenuItem>
                      <MenuItem value="hygiene">🧼 Hygiene</MenuItem>
                      <MenuItem value="nutrition">🥗 Nutrition</MenuItem>
                      <MenuItem value="exercise">💪 Exercise</MenuItem>
                      <MenuItem value="medication">💊 Medication</MenuItem>
                      <MenuItem value="mental_health">🧠 Mental Health</MenuItem>
                      <MenuItem value="work_preparation">💼 Work Prep</MenuItem>
                      <MenuItem value="wind_down">😴 Wind Down</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Brief description of this routine"
                    multiline
                    rows={2}
                  />
                </Grid>
              </Grid>

              <Typography variant="h6" sx={{ mt: 3, mb: 2, fontWeight: 600 }}>
                Tasks
              </Typography>
              {formData.tasks.map((task, index) => (
                <Box key={index} sx={{ mb: 2, p: 2, border: '1px solid #e2e8f0', borderRadius: 2 }}>
                  <Grid container spacing={2} alignItems="center">
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Task Name"
                        value={task.name}
                        onChange={(e) => updateTask(index, 'name', e.target.value)}
                        placeholder="e.g., Brush teeth"
                      />
                    </Grid>
                    <Grid item xs={6} sm={3}>
                      <TextField
                        fullWidth
                        label="Duration (min)"
                        type="number"
                        value={task.estimatedDuration}
                        onChange={(e) => updateTask(index, 'estimatedDuration', parseInt(e.target.value))}
                        inputProps={{ min: 1, max: 240 }}
                      />
                    </Grid>
                    <Grid item xs={6} sm={3}>
                      <FormControl fullWidth>
                        <InputLabel>Priority</InputLabel>
                        <Select
                          value={task.priority}
                          label="Priority"
                          onChange={(e) => updateTask(index, 'priority', e.target.value)}
                        >
                          <MenuItem value={1}>High</MenuItem>
                          <MenuItem value={2}>Medium</MenuItem>
                          <MenuItem value={3}>Low</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <FormControlLabel
                          control={
                            <Switch
                              checked={task.isOptional}
                              onChange={(e) => updateTask(index, 'isOptional', e.target.checked)}
                            />
                          }
                          label="Optional task"
                        />
                        {formData.tasks.length > 1 && (
                          <Button
                            variant="outlined"
                            color="error"
                            size="small"
                            onClick={() => removeTask(index)}
                          >
                            Remove
                          </Button>
                        )}
                      </Box>
                    </Grid>
                  </Grid>
                </Box>
              ))}
              <Button
                variant="outlined"
                startIcon={<Add />}
                onClick={addTask}
                sx={{ mb: 3 }}
              >
                Add Task
              </Button>

              <Alert severity="info" sx={{ mb: 2 }}>
                <Typography variant="body2">
                  💡 <strong>ADHD Tip:</strong> Tasks are automatically optimized with buffer time and adaptive
                  instructions to help with executive function challenges.
                </Typography>
              </Alert>
            </Box>
          </DialogContent>
          <DialogActions>
            <Button
              onClick={() => {
                setCreateDialogOpen(false);
                setEditingRoutine(null);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleCreateRoutine}
              disabled={!formData.name || formData.tasks.some(task => !task.name)}
            >
              {editingRoutine ? 'Update' : 'Create'} Routine
            </Button>
          </DialogActions>
        </Dialog>
      </motion.div>
    </Box>
  );
};

export default RoutineManager;