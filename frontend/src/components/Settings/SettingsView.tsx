import React, { useState } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  TextField,
  Button,
  Switch,
  FormControlLabel,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Alert,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  Person,
  Notifications,
  Security,
  Psychology,
  Warning as Emergency,
  Save,
  Add,
  Edit,
  Delete,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useUser } from '../../contexts/UserContext';
import { useNotification } from '../../contexts/NotificationContext';
import { ADHDChallenge, EmergencyContact } from '../../types';

const SettingsView: React.FC = () => {
  const { user, updateUser } = useUser();
  const { showNotification } = useNotification();
  const [loading, setLoading] = useState(false);
  const [emergencyContactDialog, setEmergencyContactDialog] = useState(false);
  const [editingContact, setEditingContact] = useState<EmergencyContact | null>(null);

  // Form states
  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    timezone: user?.preferences.timezone || 'America/New_York',
  });

  const [notificationSettings, setNotificationSettings] = useState({
    reminderFrequency: user?.preferences.reminderFrequency || 'moderate',
    preferredChannels: user?.preferences.preferredChannels || ['push'],
    quietHoursStart: user?.preferences.quietHours.start || '22:00',
    quietHoursEnd: user?.preferences.quietHours.end || '07:00',
  });

  const [adhdSettings, setAdhdSettings] = useState({
    primaryChallenges: user?.adhdProfile.primaryChallenges || [],
    successfulStrategies: user?.adhdProfile.successfulStrategies || [],
    triggerFactors: user?.adhdProfile.triggerFactors || [],
  });

  const [contactForm, setContactForm] = useState({
    name: '',
    relationship: '',
    phone: '',
    email: '',
    isPrimary: false,
  });

  const adhdChallengeOptions: { value: ADHDChallenge; label: string }[] = [
    { value: 'executive_dysfunction', label: 'Executive Dysfunction' },
    { value: 'time_blindness', label: 'Time Blindness' },
    { value: 'routine_disruption', label: 'Routine Disruption' },
    { value: 'overwhelm', label: 'Overwhelm' },
    { value: 'motivation_gaps', label: 'Motivation Gaps' },
    { value: 'hyperfocus', label: 'Hyperfocus' },
    { value: 'rejection_sensitivity', label: 'Rejection Sensitivity' },
  ];

  const handleSaveProfile = async () => {
    if (!user) return;

    try {
      setLoading(true);
      await updateUser({
        name: profileData.name,
        email: profileData.email,
        preferences: {
          ...user.preferences,
          timezone: profileData.timezone,
        },
      });
      showNotification('Profile updated successfully!', 'success');
    } catch (error) {
      showNotification('Failed to update profile', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNotifications = async () => {
    if (!user) return;

    try {
      setLoading(true);
      await updateUser({
        preferences: {
          ...user.preferences,
          reminderFrequency: notificationSettings.reminderFrequency as 'gentle' | 'moderate' | 'frequent',
          preferredChannels: notificationSettings.preferredChannels as ('email' | 'sms' | 'push')[],
          quietHours: {
            start: notificationSettings.quietHoursStart,
            end: notificationSettings.quietHoursEnd,
          },
        },
      });
      showNotification('Notification settings updated!', 'success');
    } catch (error) {
      showNotification('Failed to update notifications', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveADHDSettings = async () => {
    if (!user) return;

    try {
      setLoading(true);
      await updateUser({
        adhdProfile: {
          ...user.adhdProfile,
          primaryChallenges: adhdSettings.primaryChallenges,
          successfulStrategies: adhdSettings.successfulStrategies,
          triggerFactors: adhdSettings.triggerFactors,
        },
      });
      showNotification('ADHD profile updated!', 'success');
    } catch (error) {
      showNotification('Failed to update ADHD profile', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAddEmergencyContact = async () => {
    if (!user) return;

    try {
      const newContact: EmergencyContact = {
        ...contactForm,
      };

      const updatedContacts = [...(user.emergencyContacts || []), newContact];

      await updateUser({
        emergencyContacts: updatedContacts,
      });

      setEmergencyContactDialog(false);
      setContactForm({ name: '', relationship: '', phone: '', email: '', isPrimary: false });
      showNotification('Emergency contact added!', 'success');
    } catch (error) {
      showNotification('Failed to add emergency contact', 'error');
    }
  };

  const handleRemoveChallenge = (challenge: ADHDChallenge) => {
    setAdhdSettings(prev => ({
      ...prev,
      primaryChallenges: prev.primaryChallenges.filter(c => c !== challenge),
    }));
  };

  const handleAddChallenge = (challenge: ADHDChallenge) => {
    if (!adhdSettings.primaryChallenges.includes(challenge)) {
      setAdhdSettings(prev => ({
        ...prev,
        primaryChallenges: [...prev.primaryChallenges, challenge],
      }));
    }
  };

  const addStrategy = () => {
    const strategy = prompt('Enter a successful strategy:');
    if (strategy) {
      setAdhdSettings(prev => ({
        ...prev,
        successfulStrategies: [...prev.successfulStrategies, strategy],
      }));
    }
  };

  const removeStrategy = (index: number) => {
    setAdhdSettings(prev => ({
      ...prev,
      successfulStrategies: prev.successfulStrategies.filter((_, i) => i !== index),
    }));
  };

  const addTrigger = () => {
    const trigger = prompt('Enter a trigger factor:');
    if (trigger) {
      setAdhdSettings(prev => ({
        ...prev,
        triggerFactors: [...prev.triggerFactors, trigger],
      }));
    }
  };

  const removeTrigger = (index: number) => {
    setAdhdSettings(prev => ({
      ...prev,
      triggerFactors: prev.triggerFactors.filter((_, i) => i !== index),
    }));
  };

  return (
    <Box sx={{ p: 3 }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Typography variant="h4" sx={{ mb: 3, fontWeight: 700, color: '#1e293b' }}>
          Settings & Preferences
        </Typography>

        <Grid container spacing={3}>
          {/* Profile Settings */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Person sx={{ mr: 1, color: '#6366f1' }} />
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    Profile Information
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <TextField
                    label="Full Name"
                    value={profileData.name}
                    onChange={(e) => setProfileData(prev => ({ ...prev, name: e.target.value }))}
                    fullWidth
                  />

                  <TextField
                    label="Email Address"
                    type="email"
                    value={profileData.email}
                    onChange={(e) => setProfileData(prev => ({ ...prev, email: e.target.value }))}
                    fullWidth
                  />

                  <FormControl fullWidth>
                    <InputLabel>Timezone</InputLabel>
                    <Select
                      value={profileData.timezone}
                      label="Timezone"
                      onChange={(e) => setProfileData(prev => ({ ...prev, timezone: e.target.value }))}
                    >
                      <MenuItem value="America/New_York">Eastern Time</MenuItem>
                      <MenuItem value="America/Chicago">Central Time</MenuItem>
                      <MenuItem value="America/Denver">Mountain Time</MenuItem>
                      <MenuItem value="America/Los_Angeles">Pacific Time</MenuItem>
                      <MenuItem value="Europe/London">London</MenuItem>
                      <MenuItem value="Europe/Paris">Paris</MenuItem>
                    </Select>
                  </FormControl>

                  <Button
                    variant="contained"
                    startIcon={<Save />}
                    onClick={handleSaveProfile}
                    disabled={loading}
                  >
                    Save Profile
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Notification Settings */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Notifications sx={{ mr: 1, color: '#6366f1' }} />
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    Notification Preferences
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <FormControl fullWidth>
                    <InputLabel>Reminder Frequency</InputLabel>
                    <Select
                      value={notificationSettings.reminderFrequency}
                      label="Reminder Frequency"
                      onChange={(e) => setNotificationSettings(prev => ({ ...prev, reminderFrequency: e.target.value }))}
                    >
                      <MenuItem value="gentle">Gentle (fewer reminders)</MenuItem>
                      <MenuItem value="moderate">Moderate (balanced)</MenuItem>
                      <MenuItem value="frequent">Frequent (more support)</MenuItem>
                    </Select>
                  </FormControl>

                  <Box>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      Preferred Channels:
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      {['push', 'email', 'sms'].map((channel) => (
                        <FormControlLabel
                          key={channel}
                          control={
                            <Switch
                              checked={notificationSettings.preferredChannels.includes(channel)}
                              onChange={(e) => {
                                const channels = e.target.checked
                                  ? [...notificationSettings.preferredChannels, channel]
                                  : notificationSettings.preferredChannels.filter(c => c !== channel);
                                setNotificationSettings(prev => ({ ...prev, preferredChannels: channels }));
                              }}
                            />
                          }
                          label={channel.charAt(0).toUpperCase() + channel.slice(1)}
                        />
                      ))}
                    </Box>
                  </Box>

                  <Box sx={{ display: 'flex', gap: 2 }}>
                    <TextField
                      label="Quiet Hours Start"
                      type="time"
                      value={notificationSettings.quietHoursStart}
                      onChange={(e) => setNotificationSettings(prev => ({ ...prev, quietHoursStart: e.target.value }))}
                      InputLabelProps={{ shrink: true }}
                    />
                    <TextField
                      label="Quiet Hours End"
                      type="time"
                      value={notificationSettings.quietHoursEnd}
                      onChange={(e) => setNotificationSettings(prev => ({ ...prev, quietHoursEnd: e.target.value }))}
                      InputLabelProps={{ shrink: true }}
                    />
                  </Box>

                  <Button
                    variant="contained"
                    startIcon={<Save />}
                    onClick={handleSaveNotifications}
                    disabled={loading}
                  >
                    Save Notifications
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* ADHD Profile */}
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Psychology sx={{ mr: 1, color: '#6366f1' }} />
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    ADHD Profile & Preferences
                  </Typography>
                </Box>

                <Grid container spacing={3}>
                  <Grid item xs={12} md={4}>
                    <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600 }}>
                      Primary Challenges
                    </Typography>
                    <Box sx={{ mb: 2 }}>
                      {adhdSettings.primaryChallenges.map((challenge) => (
                        <Chip
                          key={challenge}
                          label={adhdChallengeOptions.find(opt => opt.value === challenge)?.label || challenge}
                          onDelete={() => handleRemoveChallenge(challenge)}
                          sx={{ mr: 1, mb: 1 }}
                          color="primary"
                        />
                      ))}
                    </Box>
                    <FormControl fullWidth>
                      <InputLabel>Add Challenge</InputLabel>
                      <Select
                        value=""
                        label="Add Challenge"
                        onChange={(e) => handleAddChallenge(e.target.value as ADHDChallenge)}
                      >
                        {adhdChallengeOptions
                          .filter(opt => !adhdSettings.primaryChallenges.includes(opt.value))
                          .map((option) => (
                            <MenuItem key={option.value} value={option.value}>
                              {option.label}
                            </MenuItem>
                          ))}
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item xs={12} md={4}>
                    <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600 }}>
                      Successful Strategies
                    </Typography>
                    <Box sx={{ mb: 2 }}>
                      {adhdSettings.successfulStrategies.map((strategy, index) => (
                        <Chip
                          key={index}
                          label={strategy}
                          onDelete={() => removeStrategy(index)}
                          sx={{ mr: 1, mb: 1 }}
                          color="success"
                        />
                      ))}
                    </Box>
                    <Button
                      variant="outlined"
                      startIcon={<Add />}
                      onClick={addStrategy}
                      fullWidth
                    >
                      Add Strategy
                    </Button>
                  </Grid>

                  <Grid item xs={12} md={4}>
                    <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600 }}>
                      Trigger Factors
                    </Typography>
                    <Box sx={{ mb: 2 }}>
                      {adhdSettings.triggerFactors.map((trigger, index) => (
                        <Chip
                          key={index}
                          label={trigger}
                          onDelete={() => removeTrigger(index)}
                          sx={{ mr: 1, mb: 1 }}
                          color="warning"
                        />
                      ))}
                    </Box>
                    <Button
                      variant="outlined"
                      startIcon={<Add />}
                      onClick={addTrigger}
                      fullWidth
                    >
                      Add Trigger
                    </Button>
                  </Grid>
                </Grid>

                <Divider sx={{ my: 2 }} />

                <Button
                  variant="contained"
                  startIcon={<Save />}
                  onClick={handleSaveADHDSettings}
                  disabled={loading}
                >
                  Save ADHD Profile
                </Button>
              </CardContent>
            </Card>
          </Grid>

          {/* Emergency Contacts */}
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Emergency sx={{ mr: 1, color: '#ef4444' }} />
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                      Emergency Contacts
                    </Typography>
                  </Box>
                  <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => setEmergencyContactDialog(true)}
                  >
                    Add Contact
                  </Button>
                </Box>

                <Alert severity="info" sx={{ mb: 2 }}>
                  <Typography variant="body2">
                    Emergency contacts will be notified during crisis situations when you need immediate support.
                  </Typography>
                </Alert>

                <Grid container spacing={2}>
                  {user?.emergencyContacts?.map((contact, index) => (
                    <Grid item xs={12} md={6} key={index}>
                      <Card variant="outlined">
                        <CardContent>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                            <Box>
                              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                                {contact.name}
                              </Typography>
                              <Typography variant="body2" color="text.secondary">
                                {contact.relationship}
                              </Typography>
                              <Typography variant="body2">
                                📞 {contact.phone}
                              </Typography>
                              {contact.email && (
                                <Typography variant="body2">
                                  ✉️ {contact.email}
                                </Typography>
                              )}
                              {contact.isPrimary && (
                                <Chip label="Primary Contact" size="small" color="primary" sx={{ mt: 1 }} />
                              )}
                            </Box>
                            <Box>
                              <Button size="small" startIcon={<Edit />} sx={{ mr: 1 }}>
                                Edit
                              </Button>
                              <Button size="small" startIcon={<Delete />} color="error">
                                Remove
                              </Button>
                            </Box>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Emergency Contact Dialog */}
        <Dialog
          open={emergencyContactDialog}
          onClose={() => setEmergencyContactDialog(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Add Emergency Contact</DialogTitle>
          <DialogContent>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
              <TextField
                label="Name"
                value={contactForm.name}
                onChange={(e) => setContactForm(prev => ({ ...prev, name: e.target.value }))}
                fullWidth
                required
              />
              <TextField
                label="Relationship"
                value={contactForm.relationship}
                onChange={(e) => setContactForm(prev => ({ ...prev, relationship: e.target.value }))}
                placeholder="e.g., Parent, Partner, Friend, Therapist"
                fullWidth
                required
              />
              <TextField
                label="Phone Number"
                value={contactForm.phone}
                onChange={(e) => setContactForm(prev => ({ ...prev, phone: e.target.value }))}
                fullWidth
                required
              />
              <TextField
                label="Email (Optional)"
                type="email"
                value={contactForm.email}
                onChange={(e) => setContactForm(prev => ({ ...prev, email: e.target.value }))}
                fullWidth
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={contactForm.isPrimary}
                    onChange={(e) => setContactForm(prev => ({ ...prev, isPrimary: e.target.checked }))}
                  />
                }
                label="Primary emergency contact"
              />
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEmergencyContactDialog(false)}>
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleAddEmergencyContact}
              disabled={!contactForm.name || !contactForm.relationship || !contactForm.phone}
            >
              Add Contact
            </Button>
          </DialogActions>
        </Dialog>
      </motion.div>
    </Box>
  );
};

export default SettingsView;