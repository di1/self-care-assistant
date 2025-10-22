import React, { useState } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  FormControlLabel,
  Checkbox,
  Alert,
  Stepper,
  Step,
  StepLabel,
  CircularProgress,
} from '@mui/material';
import {
  Psychology,
  Person,
  Notifications,
  CheckCircle,
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import { useUser } from '../../contexts/UserContext';
import { useNotification } from '../../contexts/NotificationContext';
import { userService } from '../../services/api';
import { User, ADHDChallenge } from '../../types';

const OnboardingFlow: React.FC = () => {
  const { login } = useUser();
  const { showNotification } = useNotification();
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);

  // Form data
  const [formData, setFormData] = useState({
    // Personal info
    name: '',
    email: '',
    timezone: 'America/New_York',

    // ADHD profile
    primaryChallenges: [] as ADHDChallenge[],
    successfulStrategies: [] as string[],
    triggerFactors: [] as string[],

    // Preferences
    reminderFrequency: 'moderate' as 'gentle' | 'moderate' | 'frequent',
    preferredChannels: ['push'] as ('email' | 'sms' | 'push')[],
    quietHoursStart: '22:00',
    quietHoursEnd: '07:00',

    // Terms
    agreeToTerms: false,
    agreeToDataCollection: false,
  });

  const steps = [
    'Welcome',
    'Personal Info',
    'ADHD Profile',
    'Preferences',
    'Complete Setup',
  ];

  const adhdChallengeOptions: { value: ADHDChallenge; label: string; description: string }[] = [
    {
      value: 'executive_dysfunction',
      label: 'Executive Dysfunction',
      description: 'Difficulty starting tasks, planning, or organizing'
    },
    {
      value: 'time_blindness',
      label: 'Time Blindness',
      description: 'Poor sense of time passage and time management'
    },
    {
      value: 'routine_disruption',
      label: 'Routine Disruption',
      description: 'Difficulty maintaining consistent routines'
    },
    {
      value: 'overwhelm',
      label: 'Overwhelm',
      description: 'Feeling paralyzed by multiple tasks or stimuli'
    },
    {
      value: 'motivation_gaps',
      label: 'Motivation Gaps',
      description: 'Inconsistent motivation and energy levels'
    },
    {
      value: 'hyperfocus',
      label: 'Hyperfocus',
      description: 'Getting too absorbed in tasks and losing track of time'
    },
    {
      value: 'rejection_sensitivity',
      label: 'Rejection Sensitivity',
      description: 'Strong emotional reactions to perceived criticism'
    },
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = async () => {
    try {
      setLoading(true);

      // Create user profile
      const userData = {
        name: formData.name,
        email: formData.email,
        preferences: {
          timezone: formData.timezone,
          reminderFrequency: formData.reminderFrequency,
          preferredChannels: formData.preferredChannels,
          quietHours: {
            start: formData.quietHoursStart,
            end: formData.quietHoursEnd,
          },
          language: 'en',
        },
        adhdProfile: {
          primaryChallenges: formData.primaryChallenges,
          energyPatterns: [
            {
              timeOfDay: 'morning' as const,
              energyLevel: 3 as const,
              focusLevel: 3 as const,
            },
          ],
          successfulStrategies: formData.successfulStrategies,
          triggerFactors: formData.triggerFactors,
        },
      };

      const newUser = await userService.createUser(userData);
      login(newUser);

      showNotification('Welcome! Your profile has been created successfully.', 'success');
    } catch (error) {
      console.error('Failed to create user:', error);
      showNotification('Failed to create profile. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const toggleChallenge = (challenge: ADHDChallenge) => {
    setFormData(prev => ({
      ...prev,
      primaryChallenges: prev.primaryChallenges.includes(challenge)
        ? prev.primaryChallenges.filter(c => c !== challenge)
        : [...prev.primaryChallenges, challenge],
    }));
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return formData.name && formData.email;
      case 2:
        return formData.primaryChallenges.length > 0;
      case 3:
        return true;
      case 4:
        return formData.agreeToTerms && formData.agreeToDataCollection;
      default:
        return true;
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Psychology sx={{ fontSize: 80, color: '#6366f1', mb: 2 }} />
              <Typography variant="h4" sx={{ mb: 2, fontWeight: 700 }}>
                Welcome to Your ADHD Self-Care Assistant
              </Typography>
              <Typography variant="body1" sx={{ mb: 3, color: '#64748b', maxWidth: 600, mx: 'auto' }}>
                I'm here to help you build and maintain self-care routines that work with your ADHD brain,
                not against it. Let's create a personalized experience that supports your unique needs.
              </Typography>
              <Alert severity="info" sx={{ mb: 3, textAlign: 'left', maxWidth: 600, mx: 'auto' }}>
                <Typography variant="body2">
                  <strong>What you can expect:</strong>
                  <br />• Gentle, non-judgmental reminders
                  <br />• Adaptive scheduling that learns your patterns
                  <br />• Crisis support when you need it most
                  <br />• Evidence-based ADHD accommodations
                </Typography>
              </Alert>
            </Box>
          </motion.div>
        );

      case 1:
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <Box sx={{ maxWidth: 500, mx: 'auto' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                <Person sx={{ mr: 1, color: '#6366f1' }} />
                <Typography variant="h5" sx={{ fontWeight: 600 }}>
                  Tell me about yourself
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <TextField
                  fullWidth
                  label="What should I call you?"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Your preferred name"
                />

                <TextField
                  fullWidth
                  label="Email address"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="you@example.com"
                />

                <FormControl fullWidth>
                  <InputLabel>Timezone</InputLabel>
                  <Select
                    value={formData.timezone}
                    label="Timezone"
                    onChange={(e) => setFormData(prev => ({ ...prev, timezone: e.target.value }))}
                  >
                    <MenuItem value="America/New_York">Eastern Time (EST/EDT)</MenuItem>
                    <MenuItem value="America/Chicago">Central Time (CST/CDT)</MenuItem>
                    <MenuItem value="America/Denver">Mountain Time (MST/MDT)</MenuItem>
                    <MenuItem value="America/Los_Angeles">Pacific Time (PST/PDT)</MenuItem>
                    <MenuItem value="Europe/London">London (GMT/BST)</MenuItem>
                    <MenuItem value="Europe/Paris">Paris (CET/CEST)</MenuItem>
                  </Select>
                </FormControl>
              </Box>
            </Box>
          </motion.div>
        );

      case 2:
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <Box sx={{ maxWidth: 700, mx: 'auto' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                <Psychology sx={{ mr: 1, color: '#6366f1' }} />
                <Typography variant="h5" sx={{ fontWeight: 600 }}>
                  Your ADHD Experience
                </Typography>
              </Box>

              <Typography variant="body1" sx={{ mb: 3, color: '#64748b' }}>
                Select the ADHD challenges you experience most often. This helps me provide better support
                and accommodations tailored to your specific needs.
              </Typography>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {adhdChallengeOptions.map((option) => (
                  <Card
                    key={option.value}
                    variant="outlined"
                    sx={{
                      cursor: 'pointer',
                      border: formData.primaryChallenges.includes(option.value)
                        ? '2px solid #6366f1'
                        : '1px solid #e2e8f0',
                      backgroundColor: formData.primaryChallenges.includes(option.value)
                        ? '#f0f9ff'
                        : 'white',
                      '&:hover': {
                        backgroundColor: '#f8fafc',
                      },
                    }}
                    onClick={() => toggleChallenge(option.value)}
                  >
                    <CardContent sx={{ py: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Box>
                          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                            {option.label}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {option.description}
                          </Typography>
                        </Box>
                        {formData.primaryChallenges.includes(option.value) && (
                          <CheckCircle sx={{ color: '#6366f1' }} />
                        )}
                      </Box>
                    </CardContent>
                  </Card>
                ))}
              </Box>

              <Alert severity="info" sx={{ mt: 3 }}>
                <Typography variant="body2">
                  Don't worry if you're not sure about some of these. You can always update your profile later,
                  and I'll learn your patterns as we work together.
                </Typography>
              </Alert>
            </Box>
          </motion.div>
        );

      case 3:
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <Box sx={{ maxWidth: 600, mx: 'auto' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                <Notifications sx={{ mr: 1, color: '#6366f1' }} />
                <Typography variant="h5" sx={{ fontWeight: 600 }}>
                  Notification Preferences
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <FormControl fullWidth>
                  <InputLabel>Reminder Style</InputLabel>
                  <Select
                    value={formData.reminderFrequency}
                    label="Reminder Style"
                    onChange={(e) => setFormData(prev => ({ ...prev, reminderFrequency: e.target.value as any }))}
                  >
                    <MenuItem value="gentle">
                      <Box>
                        <Typography>Gentle</Typography>
                        <Typography variant="caption" color="text.secondary">
                          Fewer, softer reminders - good for rejection sensitivity
                        </Typography>
                      </Box>
                    </MenuItem>
                    <MenuItem value="moderate">
                      <Box>
                        <Typography>Moderate</Typography>
                        <Typography variant="caption" color="text.secondary">
                          Balanced approach - most people prefer this
                        </Typography>
                      </Box>
                    </MenuItem>
                    <MenuItem value="frequent">
                      <Box>
                        <Typography>Frequent</Typography>
                        <Typography variant="caption" color="text.secondary">
                          More support and check-ins - helpful for executive dysfunction
                        </Typography>
                      </Box>
                    </MenuItem>
                  </Select>
                </FormControl>

                <Box>
                  <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600 }}>
                    How would you like to receive reminders?
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    {[
                      { value: 'push', label: '📱 App notifications' },
                      { value: 'email', label: '📧 Email' },
                      { value: 'sms', label: '📱 Text messages' },
                    ].map((channel) => (
                      <Chip
                        key={channel.value}
                        label={channel.label}
                        onClick={() => {
                          const channels = formData.preferredChannels.includes(channel.value as any)
                            ? formData.preferredChannels.filter(c => c !== channel.value)
                            : [...formData.preferredChannels, channel.value as any];
                          setFormData(prev => ({ ...prev, preferredChannels: channels }));
                        }}
                        color={formData.preferredChannels.includes(channel.value as any) ? 'primary' : 'default'}
                        variant={formData.preferredChannels.includes(channel.value as any) ? 'filled' : 'outlined'}
                      />
                    ))}
                  </Box>
                </Box>

                <Box>
                  <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
                    Quiet Hours (when you won't receive reminders)
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 2 }}>
                    <TextField
                      label="Start time"
                      type="time"
                      value={formData.quietHoursStart}
                      onChange={(e) => setFormData(prev => ({ ...prev, quietHoursStart: e.target.value }))}
                      InputLabelProps={{ shrink: true }}
                    />
                    <TextField
                      label="End time"
                      type="time"
                      value={formData.quietHoursEnd}
                      onChange={(e) => setFormData(prev => ({ ...prev, quietHoursEnd: e.target.value }))}
                      InputLabelProps={{ shrink: true }}
                    />
                  </Box>
                </Box>
              </Box>
            </Box>
          </motion.div>
        );

      case 4:
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <Box sx={{ maxWidth: 600, mx: 'auto' }}>
              <Box sx={{ textAlign: 'center', mb: 4 }}>
                <CheckCircle sx={{ fontSize: 80, color: '#10b981', mb: 2 }} />
                <Typography variant="h5" sx={{ fontWeight: 600, mb: 2 }}>
                  You're almost ready!
                </Typography>
                <Typography variant="body1" color="text.secondary">
                  Just a couple of quick agreements and we'll get you started.
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={formData.agreeToTerms}
                      onChange={(e) => setFormData(prev => ({ ...prev, agreeToTerms: e.target.checked }))}
                    />
                  }
                  label={
                    <Typography variant="body2">
                      I agree to the Terms of Service and Privacy Policy. I understand this is a supportive tool
                      and not a replacement for professional medical care.
                    </Typography>
                  }
                />

                <FormControlLabel
                  control={
                    <Checkbox
                      checked={formData.agreeToDataCollection}
                      onChange={(e) => setFormData(prev => ({ ...prev, agreeToDataCollection: e.target.checked }))}
                    />
                  }
                  label={
                    <Typography variant="body2">
                      I consent to anonymous data collection to help improve the app for the ADHD community.
                      My personal information will never be shared.
                    </Typography>
                  }
                />
              </Box>

              <Alert severity="success" sx={{ mt: 3 }}>
                <Typography variant="body2">
                  <strong>What happens next?</strong>
                  <br />• I'll learn your patterns and preferences over time
                  <br />• Start with simple routines and build gradually
                  <br />• Reach out anytime you need support or want to chat
                  <br />• Remember: progress over perfection! 💪
                </Typography>
              </Alert>
            </Box>
          </motion.div>
        );

      default:
        return null;
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 2,
      }}
    >
      <Card sx={{ maxWidth: 900, width: '100%', minHeight: 600 }}>
        <CardContent sx={{ p: 4 }}>
          <Stepper activeStep={currentStep} sx={{ mb: 4 }}>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>

          <AnimatePresence mode="wait">
            {renderStepContent()}
          </AnimatePresence>

          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
            <Button
              onClick={handleBack}
              disabled={currentStep === 0}
              variant="outlined"
            >
              Back
            </Button>

            <Box>
              {currentStep === steps.length - 1 ? (
                <Button
                  variant="contained"
                  onClick={handleComplete}
                  disabled={!canProceed() || loading}
                  startIcon={loading ? <CircularProgress size={20} /> : undefined}
                  size="large"
                >
                  {loading ? 'Creating your profile...' : 'Complete Setup'}
                </Button>
              ) : (
                <Button
                  variant="contained"
                  onClick={handleNext}
                  disabled={!canProceed()}
                  size="large"
                >
                  {currentStep === 0 ? 'Get Started' : 'Continue'}
                </Button>
              )}
            </Box>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default OnboardingFlow;