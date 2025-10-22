import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Box,
  Divider,
  IconButton,
  useTheme,
} from '@mui/material';
import {
  Dashboard,
  Schedule,
  Chat,
  TrendingUp,
  Settings,
  MenuOpen,
  Favorite,
} from '@mui/icons-material';

interface SidebarProps {
  open: boolean;
  onToggle: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ open, onToggle }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();

  const menuItems = [
    {
      text: 'Dashboard',
      icon: <Dashboard />,
      path: '/',
      description: 'Overview and daily progress',
    },
    {
      text: 'Routines',
      icon: <Schedule />,
      path: '/routines',
      description: 'Manage your self-care routines',
    },
    {
      text: 'Chat',
      icon: <Chat />,
      path: '/chat',
      description: 'Talk with your AI assistant',
    },
    {
      text: 'Progress',
      icon: <TrendingUp />,
      path: '/progress',
      description: 'Track your patterns and growth',
    },
    {
      text: 'Settings',
      icon: <Settings />,
      path: '/settings',
      description: 'Customize your experience',
    },
  ];

  const handleNavigation = (path: string) => {
    navigate(path);
  };

  const drawerWidth = open ? 280 : 80;

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: drawerWidth,
          boxSizing: 'border-box',
          background: 'linear-gradient(180deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          transition: theme.transitions.create('width', {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.enteringScreen,
          }),
          overflowX: 'hidden',
        },
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', p: 2 }}>
        {open ? (
          <Box sx={{ display: 'flex', alignItems: 'center', flexGrow: 1 }}>
            <Favorite sx={{ mr: 1, color: '#fbbf24' }} />
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              ADHD Assistant
            </Typography>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
            <Favorite sx={{ color: '#fbbf24' }} />
          </Box>
        )}

        <IconButton
          onClick={onToggle}
          sx={{
            color: 'white',
            '&:hover': {
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
            },
          }}
        >
          <MenuOpen sx={{ transform: open ? 'rotate(0deg)' : 'rotate(180deg)' }} />
        </IconButton>
      </Box>

      <Divider sx={{ borderColor: 'rgba(255, 255, 255, 0.2)' }} />

      <List sx={{ flexGrow: 1, px: 1 }}>
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;

          return (
            <ListItem key={item.text} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                onClick={() => handleNavigation(item.path)}
                sx={{
                  borderRadius: 2,
                  mx: 1,
                  backgroundColor: isActive ? 'rgba(255, 255, 255, 0.15)' : 'transparent',
                  '&:hover': {
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  },
                  '&:focus': {
                    backgroundColor: 'rgba(255, 255, 255, 0.2)',
                  },
                  minHeight: 48,
                }}
              >
                <ListItemIcon
                  sx={{
                    color: 'white',
                    minWidth: open ? 40 : 'auto',
                    justifyContent: 'center',
                  }}
                >
                  {item.icon}
                </ListItemIcon>

                {open && (
                  <ListItemText
                    primary={item.text}
                    secondary={item.description}
                    primaryTypographyProps={{
                      fontWeight: isActive ? 600 : 400,
                      fontSize: '1rem',
                    }}
                    secondaryTypographyProps={{
                      color: 'rgba(255, 255, 255, 0.7)',
                      fontSize: '0.75rem',
                    }}
                  />
                )}
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      {open && (
        <Box sx={{ p: 2, mt: 'auto' }}>
          <Box
            sx={{
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              borderRadius: 2,
              p: 2,
              textAlign: 'center',
            }}
          >
            <Typography variant="body2" sx={{ mb: 1, fontWeight: 500 }}>
              💪 You're doing great!
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.8)' }}>
              Remember: Progress over perfection
            </Typography>
          </Box>
        </Box>
      )}
    </Drawer>
  );
};

export default Sidebar;