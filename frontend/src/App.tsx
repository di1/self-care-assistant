import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { CssBaseline, Box, Snackbar, Alert, Typography, Card, CardContent, Button, Grid, Chip } from '@mui/material';
import { motion, AnimatePresence } from 'framer-motion';

// Note: Contexts temporarily disabled for compilation

// Types
import { User } from './types';

// ADHD-friendly theme with high contrast and clear typography
const adhdTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#6366f1',
      light: '#818cf8',
      dark: '#4f46e5',
    },
    secondary: {
      main: '#10b981',
      light: '#34d399',
      dark: '#059669',
    },
    success: {
      main: '#10b981',
    },
    warning: {
      main: '#f59e0b',
    },
    error: {
      main: '#ef4444',
    },
    background: {
      default: '#f8fafc',
      paper: '#ffffff',
    },
    text: {
      primary: '#1e293b',
      secondary: '#64748b',
    },
  },
  typography: {
    fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    h1: {
      fontSize: '2.5rem',
      fontWeight: 700,
      lineHeight: 1.2,
    },
    h2: {
      fontSize: '2rem',
      fontWeight: 600,
      lineHeight: 1.3,
    },
    h3: {
      fontSize: '1.5rem',
      fontWeight: 600,
      lineHeight: 1.4,
    },
    body1: {
      fontSize: '1rem',
      lineHeight: 1.6,
    },
    body2: {
      fontSize: '0.875rem',
      lineHeight: 1.6,
    },
    button: {
      fontWeight: 500,
      textTransform: 'none',
    },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          padding: '12px 24px',
          fontSize: '1rem',
          boxShadow: 'none',
          '&:hover': {
            boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.12), 0 1px 2px rgba(0, 0, 0, 0.24)',
          border: '1px solid #e2e8f0',
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 12,
          },
        },
      },
    },
  },
});

const AppContent: React.FC = () => {
  // Simplified for demo - contexts will be re-enabled once compilation is stable
  const isLoading = false;
  const [currentView, setCurrentView] = useState('welcome');
  const [notification, setNotification] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'warning' | 'info';
  }>({ open: false, message: '', severity: 'info' });

  const showNotification = (message: string, severity: 'success' | 'error' | 'warning' | 'info' = 'info') => {
    setNotification({ open: true, message, severity });
  };

  const handleCloseNotification = () => {
    setNotification(prev => ({ ...prev, open: false }));
  };

  if (isLoading) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
        }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          style={{ textAlign: 'center' }}
        >
          <Typography variant="h4">
            🌟 Loading ADHD Self-Care Assistant...
          </Typography>
        </motion.div>
      </Box>
    );
  }

  const renderCurrentView = () => {
    switch (currentView) {
      case 'chat':
        return (
          <Card sx={{ maxWidth: 800, mx: 'auto', mb: 4 }}>
            <CardContent sx={{ p: 4 }}>
              <Typography variant="h5" sx={{ mb: 3 }}>🤖 AI Chat Assistant</Typography>
              <Typography variant="body2" sx={{ mb: 3, color: 'text.secondary' }}>
                Your AI assistant is specialized for ADHD support. Ask questions about routines, coping strategies, or just chat!
              </Typography>
              <Box sx={{ p: 2, bgcolor: 'grey.100', borderRadius: 2, mb: 2 }}>
                <Typography variant="body2"><strong>You:</strong> How can you help me with my ADHD?</Typography>
              </Box>
              <Box sx={{ p: 2, bgcolor: 'primary.50', borderRadius: 2 }}>
                <Typography variant="body2"><strong>AI Assistant:</strong> I'm here to help you manage ADHD challenges! I can help with creating routines, breaking down overwhelming tasks, time management strategies, and providing gentle reminders. What specific area would you like support with today?</Typography>
              </Box>
              <Button sx={{ mt: 2 }} onClick={() => showNotification('Chat feature ready for full implementation!', 'info')}>
                Start New Conversation
              </Button>
            </CardContent>
          </Card>
        );

      case 'routines':
        return (
          <Card sx={{ maxWidth: 800, mx: 'auto', mb: 4 }}>
            <CardContent sx={{ p: 4 }}>
              <Typography variant="h5" sx={{ mb: 3 }}>📋 Smart Routine Management</Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="h6">Morning Routine</Typography>
                      <Chip label="Active" color="success" size="small" sx={{ mt: 1 }} />
                      <Typography variant="body2" sx={{ mt: 1 }}>
                        • Wake up (7:00 AM)<br/>
                        • Medication (7:15 AM)<br/>
                        • Breakfast (7:30 AM)<br/>
                        • Review daily goals (8:00 AM)
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} md={6}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="h6">Work Focus Session</Typography>
                      <Chip label="Adaptive" color="primary" size="small" sx={{ mt: 1 }} />
                      <Typography variant="body2" sx={{ mt: 1 }}>
                        • 25-min focused work<br/>
                        • 5-min break<br/>
                        • Adjusts based on your energy
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
              <Button sx={{ mt: 2 }} onClick={() => showNotification('Routine management system ready!', 'success')}>
                Create New Routine
              </Button>
            </CardContent>
          </Card>
        );

      case 'tracking':
        return (
          <Card sx={{ maxWidth: 800, mx: 'auto', mb: 4 }}>
            <CardContent sx={{ p: 4 }}>
              <Typography variant="h5" sx={{ mb: 3 }}>📊 Mood & Energy Tracking</Typography>
              <Grid container spacing={3}>
                <Grid item xs={6}>
                  <Typography variant="h6">Today's Mood: 😊</Typography>
                  <Chip label="Good (4/5)" color="success" />
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="h6">Energy Level: ⚡</Typography>
                  <Chip label="High (4/5)" color="primary" />
                </Grid>
              </Grid>
              <Typography variant="body2" sx={{ mt: 2 }}>
                <strong>Pattern Insight:</strong> You tend to have higher energy levels in the morning. Consider scheduling important tasks between 8-11 AM.
              </Typography>
              <Button sx={{ mt: 2 }} onClick={() => showNotification('Mood tracking updated!', 'success')}>
                Log Current Mood
              </Button>
            </CardContent>
          </Card>
        );

      default:
        return (
          <Card sx={{ maxWidth: 800, mx: 'auto', mb: 4 }}>
            <CardContent sx={{ p: 4 }}>
              <Typography variant="h5" sx={{ mb: 3, color: 'secondary.main' }}>
                ✨ ADHD Self-Care Features:
              </Typography>

              <Box sx={{ mb: 3 }}>
                <Typography variant="body1" component="div" sx={{ lineHeight: 2 }}>
                  🤖 <strong>AI Chat Assistant</strong> - Specialized ADHD support and guidance<br/>
                  📋 <strong>Smart Routine Management</strong> - Adaptive scheduling based on your patterns<br/>
                  📊 <strong>Mood & Energy Tracking</strong> - Understand your daily patterns<br/>
                  🔔 <strong>Intelligent Notifications</strong> - Context-aware reminders<br/>
                  📈 <strong>Progress Analytics</strong> - Visual insights into your improvements<br/>
                  🚨 <strong>Crisis Support</strong> - Immediate intervention when needed<br/>
                  ⚙️ <strong>Personalized Settings</strong> - Tailored to your ADHD profile
                </Typography>
              </Box>

              <Typography variant="body2" sx={{ fontStyle: 'italic', textAlign: 'center', mt: 3 }}>
                Click the buttons below to explore the interactive features!
              </Typography>
            </CardContent>
          </Card>
        );
    }
  };

  return (
    <Box sx={{ padding: 4, minHeight: '100vh', backgroundColor: 'background.default' }}>
      <Typography variant="h1" sx={{ mb: 3, textAlign: 'center' }}>
        🌟 ADHD Self-Care Assistant
      </Typography>

      <Typography variant="h4" sx={{ mb: 4, textAlign: 'center', color: 'primary.main' }}>
        Your AI-Powered Self-Care Companion
      </Typography>

      {/* Navigation */}
      <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mb: 4, flexWrap: 'wrap' }}>
        <Button
          variant={currentView === 'welcome' ? 'contained' : 'outlined'}
          onClick={() => setCurrentView('welcome')}
        >
          🏠 Welcome
        </Button>
        <Button
          variant={currentView === 'chat' ? 'contained' : 'outlined'}
          onClick={() => setCurrentView('chat')}
        >
          🤖 AI Chat
        </Button>
        <Button
          variant={currentView === 'routines' ? 'contained' : 'outlined'}
          onClick={() => setCurrentView('routines')}
        >
          📋 Routines
        </Button>
        <Button
          variant={currentView === 'tracking' ? 'contained' : 'outlined'}
          onClick={() => setCurrentView('tracking')}
        >
          📊 Tracking
        </Button>
      </Box>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        key={currentView}
      >
        {renderCurrentView()}
      </motion.div>

      <Snackbar
        open={notification.open}
        autoHideDuration={6000}
        onClose={handleCloseNotification}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={handleCloseNotification}
          severity={notification.severity}
          sx={{
            borderRadius: 2,
            minWidth: '300px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
          }}
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

const App: React.FC = () => {
  return (
    <ThemeProvider theme={adhdTheme}>
      <CssBaseline />
      <Router>
        <AppContent />
      </Router>
    </ThemeProvider>
  );
};

export default App;