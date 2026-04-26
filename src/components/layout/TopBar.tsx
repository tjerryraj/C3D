import { AppBar, Toolbar, Typography, IconButton, Box, Chip, Switch, Tooltip } from '@mui/material';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import NotificationsIcon from '@mui/icons-material/Notifications';
import PlayCircleIcon from '@mui/icons-material/PlayCircle';
import { Badge } from '@mui/material';
import { useApp } from '../../context/AppContext';
import { demoTimeline } from '../../data/demoTimeline';

export default function TopBar() {
  const { state, dispatch, startDemo, stopDemo } = useApp();
  const unacknowledged = state.anomalyEvents.filter(e => !e.acknowledged).length
    + state.incidentEvents.filter(e => !e.acknowledged).length;
  const pendingC3 = state.c3Messages.filter(m => m.role === 'assistant' && m.recommendation?.status === 'pending').length;

  return (
    <AppBar
      position="fixed"
      elevation={0}
      sx={{
        zIndex: theme => theme.zIndex.drawer + 1,
        background: theme =>
          theme.palette.mode === 'dark' ? 'rgba(10,10,10,0.97)' : 'rgba(13,71,161,0.98)',
        backdropFilter: 'blur(8px)',
        borderBottom: theme =>
          theme.palette.mode === 'dark' ? '1px solid rgba(255,255,255,0.07)' : '1px solid rgba(255,255,255,0.12)',
      }}
    >
      <Toolbar variant="dense" sx={{ minHeight: 56, gap: 1.5 }}>
        <Box sx={{ flex: 1 }} />

        {/* Demo Mode */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Chip
            label="DEMO MODE"
            size="small"
            color={state.demoRunning ? 'warning' : 'default'}
            sx={{
              fontWeight: 700, fontSize: '0.65rem', letterSpacing: '0.06em',
              opacity: state.demoRunning ? 1 : 0.6,
              background: state.demoRunning ? undefined : 'rgba(255,255,255,0.1)',
              color: state.demoRunning ? undefined : 'rgba(255,255,255,0.7)',
            }}
          />
          <Switch
            checked={state.demoRunning}
            onChange={() => state.demoRunning ? stopDemo() : startDemo()}
            size="small"
            color="warning"
          />
        </Box>

        {state.demoRunning && (
          <Chip
            icon={<PlayCircleIcon sx={{ fontSize: 13 }} />}
            label={`Step ${state.demoStep} / ${demoTimeline.length}`}
            size="small"
            color="warning"
            variant="outlined"
            sx={{ fontSize: '0.68rem', animation: 'pulse 2s infinite' }}
          />
        )}

        <Box sx={{ width: 1, height: 22, background: 'rgba(255,255,255,0.15)' }} />

        {pendingC3 > 0 && (
          <Tooltip title={`${pendingC3} pending C3 recommendation${pendingC3 > 1 ? 's' : ''}`}>
            <Chip
              label={`C3: ${pendingC3} recommendation${pendingC3 > 1 ? 's' : ''}`}
              size="small"
              color="primary"
              sx={{ fontSize: '0.68rem', fontWeight: 700, animation: 'pulse 2s infinite' }}
            />
          </Tooltip>
        )}

        <Tooltip title={`${unacknowledged} unacknowledged alerts`}>
          <IconButton size="small" sx={{ color: 'rgba(255,255,255,0.85)' }}>
            <Badge badgeContent={unacknowledged} color="error">
              <NotificationsIcon fontSize="small" />
            </Badge>
          </IconButton>
        </Tooltip>

        <Tooltip title={state.darkMode ? 'Switch to light mode' : 'Switch to dark mode'}>
          <IconButton
            size="small"
            onClick={() => dispatch({ type: 'SET_DARK_MODE', payload: !state.darkMode })}
            sx={{ color: 'rgba(255,255,255,0.85)' }}
          >
            {state.darkMode ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
          </IconButton>
        </Tooltip>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
          <Box sx={{
            width: 7, height: 7, borderRadius: '50%', background: '#66BB6A',
            boxShadow: '0 0 6px #66BB6A', animation: 'pulse 2s infinite',
          }} />
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.68rem' }}>LIVE</Typography>
        </Box>
      </Toolbar>

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.45} }
      `}</style>
    </AppBar>
  );
}
