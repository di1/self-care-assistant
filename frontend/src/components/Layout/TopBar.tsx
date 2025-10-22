import React, { useState } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Box,
  Avatar,
  Menu,
  MenuItem,
  Badge,
  Chip,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Notifications,
  AccountCircle,
  Brightness4,
  Help,
} from '@mui/icons-material';
import { useUser } from '../../contexts/UserContext';

interface TopBarProps {
  onMenuClick: () => void;
  showNotification: (message: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
}

const TopBar: React.FC<TopBarProps> = ({ onMenuClick, showNotification }) => {
  const { user } = useUser();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const handleProfileMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleProfileMenuClose = () => {
    setAnchorEl(null);
  };

  const handleNotificationClick = () => {
    showNotification('No new notifications', 'info');
  };

  const getCurrentTimeGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return '🌅 Good morning';
    if (hour < 17) return '☀️ Good afternoon';
    if (hour < 21) return '🌇 Good evening';
    return '🌙 Good night';
  };

  const getMotivationalMessage = () => {
    const messages = [
      'You\'re doing amazing! 💪',
      'One step at a time 🚶‍♀️',
      'Progress over perfection ✨',
      'Your journey matters 🌟',
      'Small wins count too 🎉',
    ];
    return messages[Math.floor(Math.random() * messages.length)];
  };

  return (
    <AppBar
      position="fixed"
      elevation={1}
      sx={{
        zIndex: (theme) => theme.zIndex.drawer + 1,
        backgroundColor: 'white',
        color: '#1e293b',
        borderBottom: '1px solid #e2e8f0',
      }}
    >
      <Toolbar sx={{ justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <IconButton
            edge="start"
            color="inherit"
            aria-label="menu"
            onClick={onMenuClick}
            sx={{ mr: 2 }}
          >
            <MenuIcon />
          </IconButton>

          <Box>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 0 }}>
              {getCurrentTimeGreeting()}, {user?.name || 'there'}!
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748b', fontSize: '0.875rem' }}>
              {getMotivationalMessage()}
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {/* Current mood indicator */}
          <Chip
            label="😊 Good mood"
            size="small"
            variant="outlined"
            sx={{
              borderColor: '#10b981',
              color: '#10b981',
              fontWeight: 500,
            }}
          />

          <IconButton
            color="inherit"
            onClick={handleNotificationClick}
            aria-label="notifications"
          >
            <Badge badgeContent={0} color="primary">
              <Notifications />
            </Badge>
          </IconButton>

          <IconButton
            color="inherit"
            onClick={() => showNotification('Dark mode coming soon!', 'info')}
            aria-label="toggle theme"
          >
            <Brightness4 />
          </IconButton>

          <IconButton
            color="inherit"
            onClick={() => showNotification('Help docs coming soon!', 'info')}
            aria-label="help"
          >
            <Help />
          </IconButton>

          <IconButton
            edge="end"
            aria-label="account menu"
            aria-controls="profile-menu"
            aria-haspopup="true"
            onClick={handleProfileMenuOpen}
            color="inherit"
          >
            <Avatar
              sx={{
                width: 32,
                height: 32,
                backgroundColor: '#6366f1',
                fontSize: '1rem',
              }}
            >
              {user?.name?.charAt(0)?.toUpperCase() || <AccountCircle />}
            </Avatar>
          </IconButton>

          <Menu
            id="profile-menu"
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleProfileMenuClose}
            onClick={handleProfileMenuClose}
            PaperProps={{
              elevation: 3,
              sx: {
                mt: 1.5,
                minWidth: 200,
                '& .MuiMenuItem-root': {
                  px: 2,
                  py: 1,
                },
              },
            }}
            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
          >
            <MenuItem onClick={handleProfileMenuClose}>
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  {user?.name || 'User'}
                </Typography>
                <Typography variant="caption" sx={{ color: '#64748b' }}>
                  {user?.email || 'user@example.com'}
                </Typography>
              </Box>
            </MenuItem>
            <MenuItem onClick={handleProfileMenuClose}>My Profile</MenuItem>
            <MenuItem onClick={handleProfileMenuClose}>Emergency Contacts</MenuItem>
            <MenuItem onClick={handleProfileMenuClose}>Privacy Settings</MenuItem>
            <MenuItem
              onClick={() => {
                handleProfileMenuClose();
                showNotification('Signed out successfully', 'success');
              }}
              sx={{ color: '#ef4444' }}
            >
              Sign Out
            </MenuItem>
          </Menu>
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default TopBar;