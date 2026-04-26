import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Drawer, List, ListItemButton, ListItemIcon, ListItemText,
  Tooltip, Box, Typography, Divider, Badge,
} from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import DirectionsBoatIcon from '@mui/icons-material/DirectionsBoat';
import GpsFixedIcon from '@mui/icons-material/GpsFixed';
import ShieldIcon from '@mui/icons-material/Shield';
import ArticleIcon from '@mui/icons-material/Article';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import ManageSearchIcon from '@mui/icons-material/ManageSearch';
import { useApp } from '../../context/AppContext';
import { getInitialGapBadgeCount } from '../../data/mockGaps';

const DRAWER_WIDTH = 220;
const COLLAPSED_WIDTH = 64;

const navItems = [
  { path: '/',        label: 'Situation Picture',   icon: <DashboardIcon /> },
  { path: '/vessels', label: 'VOI Tracker',          icon: <DirectionsBoatIcon /> },
  { path: '/entities',label: 'VVOCC',                icon: <AccountTreeIcon /> },
  { path: '/anomaly', label: 'Anomaly Rules',         icon: <GpsFixedIcon /> },
  { path: '/threats', label: 'Threat Assessment',     icon: <ShieldIcon /> },
  { path: '/news',    label: 'Intelligence Feed',     icon: <ArticleIcon />,      badge: 'news' },
  { path: '/gaps',    label: 'Information Gap',       icon: <ManageSearchIcon />, badge: 'gaps' },
];

export default function Sidebar() {
  const { state } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  const unreadNews = state.newsArticles.filter(a => !a.read).length;
  const criticalVessels = state.vessels.filter(v => v.threatLevel === 'critical').length;
  const openGaps = getInitialGapBadgeCount();

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: collapsed ? COLLAPSED_WIDTH : DRAWER_WIDTH,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: collapsed ? COLLAPSED_WIDTH : DRAWER_WIDTH,
          overflowX: 'hidden',
          transition: 'width 0.2s ease',
          display: 'flex',
          flexDirection: 'column',
        },
      }}
    >
      {/* Logo */}
      <Box
        onClick={() => setCollapsed(c => !c)}
        sx={{
          p: 2,
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          cursor: 'pointer',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          minHeight: 64,
          background: 'rgba(0,0,0,0.2)',
        }}
      >
        <Box sx={{
          width: 32, height: 32, borderRadius: '8px',
          background: 'linear-gradient(135deg, #29B6F6, #0097A7)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          <DirectionsBoatIcon sx={{ fontSize: 18, color: '#fff' }} />
        </Box>
        {!collapsed && (
          <Box>
            <Typography variant="subtitle2" sx={{ color: '#fff', lineHeight: 1.2, fontWeight: 700 }}>
              C3 Maritime
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.65rem' }}>
              Security Intelligence
            </Typography>
          </Box>
        )}
      </Box>

      {/* Critical alert banner */}
      {criticalVessels > 0 && (
        <Box sx={{
          mx: 1, mt: 1, p: 1, borderRadius: 1,
          background: 'rgba(239,83,80,0.2)',
          border: '1px solid rgba(239,83,80,0.4)',
          display: 'flex', alignItems: 'center', gap: 1,
        }}>
          <WarningAmberIcon sx={{ fontSize: 16, color: '#EF5350', flexShrink: 0 }} />
          {!collapsed && (
            <Typography variant="caption" sx={{ color: '#EF5350', fontWeight: 600 }}>
              {criticalVessels} CRITICAL vessel{criticalVessels > 1 ? 's' : ''}
            </Typography>
          )}
        </Box>
      )}

      <List sx={{ flex: 1, pt: 1 }}>
        {navItems.map(item => {
          const isActive = location.pathname === item.path;
          const badge = item.badge === 'news' ? unreadNews
                      : item.badge === 'gaps' ? openGaps
                      : 0;

          return (
            <Tooltip key={item.path} title={collapsed ? item.label : ''} placement="right">
              <ListItemButton
                onClick={() => navigate(item.path)}
                sx={{
                  mx: 1, mb: 0.5, borderRadius: 1.5,
                  minHeight: 44,
                  background: isActive ? 'rgba(41,182,246,0.2)' : 'transparent',
                  border: isActive ? '1px solid rgba(41,182,246,0.3)' : '1px solid transparent',
                  '&:hover': { background: 'rgba(255,255,255,0.08)' },
                  px: collapsed ? 1.5 : 2,
                  justifyContent: collapsed ? 'center' : 'flex-start',
                }}
              >
                <ListItemIcon sx={{
                  color: isActive ? '#29B6F6' : 'rgba(255,255,255,0.6)',
                  minWidth: collapsed ? 0 : 36,
                  justifyContent: 'center',
                }}>
                  {badge > 0 ? (
                    <Badge badgeContent={badge} color="error" sx={{ '& .MuiBadge-badge': { fontSize: '0.6rem' } }}>
                      {item.icon}
                    </Badge>
                  ) : item.icon}
                </ListItemIcon>
                {!collapsed && (
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{
                      fontSize: '0.82rem',
                      fontWeight: isActive ? 600 : 400,
                      color: isActive ? '#29B6F6' : 'rgba(255,255,255,0.85)',
                    }}
                  />
                )}
              </ListItemButton>
            </Tooltip>
          );
        })}
      </List>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)' }} />
      <Box sx={{ p: 1.5, textAlign: 'center' }}>
        {!collapsed && (
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.6rem' }}>
            C3 Maritime Intelligence v1.0
          </Typography>
        )}
      </Box>
    </Drawer>
  );
}
