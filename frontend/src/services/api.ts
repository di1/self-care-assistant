import axios from 'axios';
import { User, Routine, ChatMessage, ChatResponse, RoutineListResponse, ApiResponse } from '../types';

// Configure axios defaults
const API_BASE_URL = process.env.REACT_APP_API_URL || 'https://your-api-gateway-url.execute-api.us-east-1.amazonaws.com/prod';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for logging and auth
api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    console.log(`API Response: ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error('API Response Error:', error.response?.data || error.message);

    if (error.response?.status === 404 && error.config.url?.includes('/users/')) {
      // User not found - this is expected for new users
      return Promise.reject(new Error('USER_NOT_FOUND'));
    }

    if (error.response?.status >= 500) {
      return Promise.reject(new Error('Server error. Please try again later.'));
    }

    if (error.code === 'NETWORK_ERROR') {
      return Promise.reject(new Error('Network error. Please check your connection.'));
    }

    return Promise.reject(error);
  }
);

// User Service
export const userService = {
  async getUser(userId: string): Promise<User | null> {
    try {
      const response = await api.get(`/users/${userId}`);
      return response.data;
    } catch (error) {
      if (error instanceof Error && error.message === 'USER_NOT_FOUND') {
        return null;
      }
      throw error;
    }
  },

  async createUser(userData: Omit<User, 'userId' | 'createdAt' | 'updatedAt'>): Promise<User> {
    const response = await api.post('/users', {
      ...userData,
      userId: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    });
    return response.data;
  },

  async updateUser(userId: string, updates: Partial<User>): Promise<User> {
    const response = await api.put(`/users/${userId}`, updates);
    return response.data;
  },
};

// Routine Service
export const routineService = {
  async getUserRoutines(userId: string): Promise<RoutineListResponse> {
    const response = await api.get(`/routines/${userId}`);
    return response.data;
  },

  async createRoutine(routineData: Omit<Routine, 'routineId' | 'createdAt' | 'updatedAt'>): Promise<Routine> {
    const response = await api.post('/routines', routineData);
    return response.data.routine;
  },

  async updateRoutine(userId: string, routineId: string, updates: Partial<Routine>): Promise<void> {
    await api.put('/routines', {
      userId,
      routineId,
      updates,
    });
  },

  async deleteRoutine(userId: string, routineId: string): Promise<void> {
    await api.delete('/routines', {
      data: { userId, routineId },
    });
  },

  async markTaskComplete(
    userId: string,
    routineId: string,
    taskId: string,
    completionData: {
      completedAt: number;
      actualDuration?: number;
      difficulty?: 1 | 2 | 3 | 4 | 5;
      notes?: string;
    }
  ): Promise<void> {
    await api.post('/routines/complete-task', {
      userId,
      routineId,
      taskId,
      completionData,
    });
  },
};

// Agent/Chat Service
export const chatService = {
  async sendMessage(
    userId: string,
    message: string,
    context?: {
      mood?: number;
      energy?: number;
      recentRoutines?: string[];
      location?: string;
    }
  ): Promise<ChatResponse> {
    const response = await api.post('/agent', {
      userId,
      message,
      context,
    });
    return response.data;
  },

  async getConversationHistory(userId: string, limit: number = 50): Promise<ChatMessage[]> {
    // This would be implemented if the backend provided conversation history
    // For now, we'll manage chat history locally
    const stored = localStorage.getItem(`adhd_chat_history_${userId}`);
    if (stored) {
      const history = JSON.parse(stored);
      return history.slice(-limit);
    }
    return [];
  },

  saveMessageToHistory(userId: string, message: ChatMessage): void {
    const key = `adhd_chat_history_${userId}`;
    const stored = localStorage.getItem(key);
    const history = stored ? JSON.parse(stored) : [];

    history.push(message);

    // Keep only the last 100 messages
    if (history.length > 100) {
      history.splice(0, history.length - 100);
    }

    localStorage.setItem(key, JSON.stringify(history));
  },
};

// Analytics Service (for progress tracking)
export const analyticsService = {
  async getProgressData(userId: string, days: number = 30): Promise<Array<{
    date: string;
    completed: number;
    total: number;
    mood?: number;
    energy?: number;
  }>> {
    // This would be implemented with proper analytics endpoints
    // For now, simulate some data
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - (days * 24 * 60 * 60 * 1000));

    const data = [];
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      data.push({
        date: d.toISOString().split('T')[0],
        completed: Math.floor(Math.random() * 5) + 1,
        total: Math.floor(Math.random() * 3) + 4,
        mood: Math.floor(Math.random() * 3) + 3,
        energy: Math.floor(Math.random() * 3) + 3,
      });
    }

    return data;
  },

  async getDashboardStats(userId: string): Promise<{
    completedToday: number;
    totalRoutines: number;
    currentStreak: number;
    weeklyProgress: number;
  }> {
    // This would be calculated from actual user data
    return {
      completedToday: 3,
      totalRoutines: 5,
      currentStreak: 7,
      weeklyProgress: 0.75,
    };
  },
};

// Health check
export const healthService = {
  async checkHealth(): Promise<boolean> {
    try {
      const response = await api.get('/health');
      return response.status === 200;
    } catch {
      return false;
    }
  },
};

// Error handling utility
export const handleApiError = (error: any): string => {
  if (error.response?.data?.error) {
    return error.response.data.error;
  }

  if (error.message) {
    return error.message;
  }

  return 'An unexpected error occurred';
};

// Offline support utilities
export const offlineService = {
  saveForOffline(key: string, data: any): void {
    try {
      localStorage.setItem(`offline_${key}`, JSON.stringify({
        data,
        timestamp: Date.now(),
      }));
    } catch (error) {
      console.warn('Failed to save offline data:', error);
    }
  },

  getOfflineData(key: string, maxAge: number = 24 * 60 * 60 * 1000): any | null {
    try {
      const stored = localStorage.getItem(`offline_${key}`);
      if (!stored) return null;

      const { data, timestamp } = JSON.parse(stored);
      if (Date.now() - timestamp > maxAge) {
        localStorage.removeItem(`offline_${key}`);
        return null;
      }

      return data;
    } catch (error) {
      console.warn('Failed to get offline data:', error);
      return null;
    }
  },

  clearOfflineData(key?: string): void {
    if (key) {
      localStorage.removeItem(`offline_${key}`);
    } else {
      // Clear all offline data
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('offline_')) {
          localStorage.removeItem(key);
        }
      });
    }
  },
};

export default api;