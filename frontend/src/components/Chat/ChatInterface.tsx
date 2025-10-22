import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Paper,
  TextField,
  Button,
  Typography,
  Card,
  CardContent,
  Chip,
  IconButton,
  Alert,
  Slider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
} from '@mui/material';
import {
  Send,
  Mic,
  MicOff,
  Mood,
  Battery3Bar,
  Psychology,
  Warning as Emergency,
  Lightbulb,
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import { useUser } from '../../contexts/UserContext';
import { useNotification } from '../../contexts/NotificationContext';
import { chatService } from '../../services/api';
import { ChatMessage, MoodLevel, EnergyLevel } from '../../types';

const ChatInterface: React.FC = () => {
  const { user } = useUser();
  const { showNotification } = useNotification();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [currentMood, setCurrentMood] = useState<MoodLevel>(3);
  const [currentEnergy, setCurrentEnergy] = useState<EnergyLevel>(3);
  const [isListening, setIsListening] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadChatHistory();
  }, [user]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadChatHistory = async () => {
    if (!user) return;

    try {
      const history = await chatService.getConversationHistory(user.userId);
      setMessages(history);
    } catch (error) {
      console.error('Failed to load chat history:', error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || !user || loading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      type: 'user',
      content: inputMessage,
      timestamp: Date.now(),
      context: {
        currentMood,
        currentEnergy,
      },
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setLoading(true);

    try {
      const response = await chatService.sendMessage(
        user.userId,
        inputMessage,
        {
          mood: currentMood,
          energy: currentEnergy,
          location: 'home',
        }
      );

      const agentMessage: ChatMessage = {
        id: `agent-${Date.now()}`,
        type: 'agent',
        content: response.message,
        timestamp: response.timestamp,
        suggestions: response.suggestions,
        routineAdjustments: response.routineAdjustments,
        escalationRequired: response.escalationRequired,
      };

      setMessages(prev => [...prev, agentMessage]);

      // Save messages to local storage
      chatService.saveMessageToHistory(user.userId, userMessage);
      chatService.saveMessageToHistory(user.userId, agentMessage);

      // Handle escalation if needed
      if (response.escalationRequired) {
        showNotification(
          'I\'ve noticed you might need additional support. Consider reaching out to a professional.',
          'warning'
        );
      }

    } catch (error) {
      console.error('Failed to send message:', error);
      showNotification('Failed to send message. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  const handleVoiceToggle = () => {
    setIsListening(!isListening);
    if (!isListening) {
      showNotification('Voice input coming soon!', 'info');
    }
  };

  const handleQuickResponse = (response: string) => {
    setInputMessage(response);
  };

  const quickResponses = [
    "I'm feeling overwhelmed today",
    "I completed my morning routine!",
    "I'm struggling to get started",
    "Can you help me break down a task?",
    "I'm having a good day",
    "I need some encouragement",
  ];

  const getMoodLabel = (mood: number) => {
    const labels = ['Very Low', 'Low', 'Okay', 'Good', 'Great'];
    return labels[mood - 1] || 'Okay';
  };

  const getEnergyLabel = (energy: number) => {
    const labels = ['Exhausted', 'Tired', 'Okay', 'Energetic', 'High Energy'];
    return labels[energy - 1] || 'Okay';
  };

  const getMoodColor = (mood: number) => {
    const colors = ['#ef4444', '#f97316', '#f59e0b', '#10b981', '#059669'];
    return colors[mood - 1] || '#f59e0b';
  };

  const getEnergyColor = (energy: number) => {
    const colors = ['#6b7280', '#9ca3af', '#f59e0b', '#10b981', '#059669'];
    return colors[energy - 1] || '#f59e0b';
  };

  return (
    <Box sx={{ height: 'calc(100vh - 120px)', display: 'flex', flexDirection: 'column' }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        style={{ height: '100%', display: 'flex', flexDirection: 'column' }}
      >
        {/* Header */}
        <Paper sx={{ p: 2, mb: 2, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
          <Typography variant="h5" sx={{ fontWeight: 600, mb: 2 }}>
            💬 Chat with Your AI Assistant
          </Typography>

          {/* Mood and Energy Controls */}
          <Box sx={{ display: 'flex', gap: 4, alignItems: 'center' }}>
            <Box sx={{ minWidth: 200 }}>
              <Typography variant="body2" sx={{ mb: 1, opacity: 0.9 }}>
                <Mood sx={{ fontSize: 16, mr: 1, verticalAlign: 'middle' }} />
                Mood: {getMoodLabel(currentMood)}
              </Typography>
              <Slider
                value={currentMood}
                onChange={(_, value) => setCurrentMood(value as MoodLevel)}
                min={1}
                max={5}
                step={1}
                marks
                sx={{
                  color: getMoodColor(currentMood),
                  '& .MuiSlider-thumb': {
                    backgroundColor: getMoodColor(currentMood),
                  },
                  '& .MuiSlider-track': {
                    backgroundColor: getMoodColor(currentMood),
                  },
                }}
              />
            </Box>

            <Box sx={{ minWidth: 200 }}>
              <Typography variant="body2" sx={{ mb: 1, opacity: 0.9 }}>
                <Battery3Bar sx={{ fontSize: 16, mr: 1, verticalAlign: 'middle' }} />
                Energy: {getEnergyLabel(currentEnergy)}
              </Typography>
              <Slider
                value={currentEnergy}
                onChange={(_, value) => setCurrentEnergy(value as EnergyLevel)}
                min={1}
                max={5}
                step={1}
                marks
                sx={{
                  color: getEnergyColor(currentEnergy),
                  '& .MuiSlider-thumb': {
                    backgroundColor: getEnergyColor(currentEnergy),
                  },
                  '& .MuiSlider-track': {
                    backgroundColor: getEnergyColor(currentEnergy),
                  },
                }}
              />
            </Box>
          </Box>
        </Paper>

        {/* Messages Area */}
        <Box sx={{ flexGrow: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <Paper sx={{ flexGrow: 1, p: 2, overflow: 'auto', backgroundColor: '#f8fafc' }}>
            {messages.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Psychology sx={{ fontSize: 64, color: '#6366f1', mb: 2 }} />
                <Typography variant="h6" sx={{ mb: 1, color: '#64748b' }}>
                  Hi {user?.name}! I'm here to help.
                </Typography>
                <Typography variant="body2" sx={{ mb: 3, color: '#64748b' }}>
                  Feel free to share how you're doing, ask about your routines, or just chat about your day.
                </Typography>

                <Typography variant="body2" sx={{ mb: 2, fontWeight: 500 }}>
                  Quick responses:
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, justifyContent: 'center' }}>
                  {quickResponses.slice(0, 3).map((response, index) => (
                    <Chip
                      key={index}
                      label={response}
                      onClick={() => handleQuickResponse(response)}
                      sx={{ cursor: 'pointer' }}
                    />
                  ))}
                </Box>
              </Box>
            ) : (
              <Box>
                <AnimatePresence>
                  {messages.map((message) => (
                    <motion.div
                      key={message.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.3 }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: message.type === 'user' ? 'flex-end' : 'flex-start',
                          mb: 2,
                        }}
                      >
                        <Card
                          sx={{
                            maxWidth: '70%',
                            backgroundColor: message.type === 'user' ? '#6366f1' : 'white',
                            color: message.type === 'user' ? 'white' : 'inherit',
                          }}
                        >
                          <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                            <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                              {message.content}
                            </Typography>

                            {message.suggestions && message.suggestions.length > 0 && (
                              <Box sx={{ mt: 2 }}>
                                <Typography variant="body2" sx={{ mb: 1, fontWeight: 500 }}>
                                  <Lightbulb sx={{ fontSize: 16, mr: 1, verticalAlign: 'middle' }} />
                                  Suggestions:
                                </Typography>
                                {message.suggestions.map((suggestion, index) => (
                                  <Chip
                                    key={index}
                                    label={suggestion.content}
                                    size="small"
                                    sx={{ mr: 1, mb: 1 }}
                                    color={suggestion.priority === 1 ? 'error' : suggestion.priority === 2 ? 'warning' : 'default'}
                                  />
                                ))}
                              </Box>
                            )}

                            {message.escalationRequired && (
                              <Alert severity="warning" sx={{ mt: 2 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                  <Emergency sx={{ mr: 1 }} />
                                  <Typography variant="body2">
                                    Additional support resources are available if needed.
                                  </Typography>
                                </Box>
                              </Alert>
                            )}

                            <Typography
                              variant="caption"
                              sx={{
                                display: 'block',
                                mt: 1,
                                opacity: 0.7,
                                fontSize: '0.75rem',
                              }}
                            >
                              {new Date(message.timestamp).toLocaleTimeString()}
                            </Typography>
                          </CardContent>
                        </Card>
                      </Box>
                    </motion.div>
                  ))}
                </AnimatePresence>
                <div ref={messagesEndRef} />
              </Box>
            )}
          </Paper>
        </Box>

        {/* Quick Responses */}
        {messages.length > 0 && (
          <Box sx={{ py: 1 }}>
            <Typography variant="body2" sx={{ mb: 1, color: '#64748b' }}>
              Quick responses:
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {quickResponses.map((response, index) => (
                <Chip
                  key={index}
                  label={response}
                  onClick={() => handleQuickResponse(response)}
                  size="small"
                  sx={{ cursor: 'pointer' }}
                />
              ))}
            </Box>
          </Box>
        )}

        {/* Input Area */}
        <Paper sx={{ p: 2, mt: 1 }}>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-end' }}>
            <TextField
              fullWidth
              multiline
              maxRows={4}
              placeholder="Share how you're feeling, ask about routines, or just say hi..."
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={loading}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 3,
                },
              }}
            />

            <IconButton
              onClick={handleVoiceToggle}
              color={isListening ? 'primary' : 'default'}
              sx={{ mb: 0.5 }}
            >
              {isListening ? <Mic /> : <MicOff />}
            </IconButton>

            <Button
              variant="contained"
              onClick={handleSendMessage}
              disabled={!inputMessage.trim() || loading}
              sx={{
                borderRadius: 3,
                px: 3,
                py: 1.5,
                minWidth: 'auto',
              }}
            >
              {loading ? <CircularProgress size={20} color="inherit" /> : <Send />}
            </Button>
          </Box>

          <Typography variant="caption" sx={{ color: '#64748b', mt: 1, display: 'block' }}>
            💡 Your AI assistant understands ADHD challenges and provides personalized support.
          </Typography>
        </Paper>
      </motion.div>
    </Box>
  );
};

export default ChatInterface;