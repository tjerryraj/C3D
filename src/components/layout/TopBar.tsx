import { useState, useEffect } from 'react';
import { AppBar, Toolbar, Typography, IconButton, Box, Chip, Switch, Tooltip, Button } from '@mui/material';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import NotificationsIcon from '@mui/icons-material/Notifications';
import PlayCircleIcon from '@mui/icons-material/PlayCircle';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { Badge } from '@mui/material';
import { useApp } from '../../context/AppContext';
import { demoTimeline } from '../../data/demoTimeline';

export default function TopBar() {
  const { state, dispatch, startDemo, stopDemo } = useApp();

  // Live UTC clock — ticks every second
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const unacknowledged =
    state.anomalyEvents.filter(e => !e.acknowledged).length +
    state.incidentEvents.filter(e => !e.acknowledged).length;

  const criticalCount = state.vessels.filter(v => v.threatLevel === 'critical').length;
  const highCount     = state.vessels.filter(v => v.threatLevel === 'high').length;

  // Format UTC time / date
  const utcTime = now.toLocaleTimeString('en-GB', { timeZone: 'UTC', hour12: false });
  const utcDate = now.toLocaleDateString('en-GB', {
    timeZone: 'UTC', weekday: 'short', day: '2-digit', month: 'short',
  }).toUpperCase(); // e.g. "SUN 26 APR"

  // Derive worst active threat level for the indicator cell
  const threatValue = criticalCount > 0 ? criticalCount : highCount > 0 ? highCount : 0;
  const threatLabel = criticalCount > 0 ? 'CRITICAL' : highCount > 0 ? 'HIGH' : 'NOMINAL';
  const threatColor = criticalCount > 0 ? '#EF5350' : highCount > 0 ? '#FFA726' : '#66BB6A';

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
          theme.palette.mode === 'dark'
            ? '1px solid rgba(255,255,255,0.07)'
            : '1px solid rgba(255,255,255,0.12)',
      }}
    >
      <Toolbar variant="dense" sx={{ minHeight: 56, gap: 1.5 }}>
        {/* ── Demo mode (left) ──────────────────────────────────────────── */}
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

        {/* ── Tour C3 Assistant button ───────────────────────────────────── */}
        <Tooltip title="Take a guided tour of all C3 Assistant features">
          <Button
            size="small"
            variant={state.tourActive ? 'contained' : 'outlined'}
            startIcon={<AutoAwesomeIcon sx={{ fontSize: 14 }} />}
            onClick={() => dispatch({ type: 'SET_TOUR_ACTIVE', payload: !state.tourActive })}
            sx={{
              fontSize: '0.65rem',
              fontWeight: 700,
              letterSpacing: '0.04em',
              py: 0.5,
              px: 1.25,
              whiteSpace: 'nowrap',
              borderColor: 'rgba(41,182,246,0.45)',
              color: state.tourActive ? '#fff' : 'rgba(41,182,246,0.9)',
              background: state.tourActive
                ? 'linear-gradient(135deg,#1565C0,#0097A7)'
                : 'rgba(41,182,246,0.08)',
              '&:hover': {
                borderColor: '#29B6F6',
                background: state.tourActive
                  ? 'linear-gradient(135deg,#1976D2,#00ACC1)'
                  : 'rgba(41,182,246,0.15)',
              },
              boxShadow: state.tourActive ? '0 0 12px rgba(41,182,246,0.4)' : 'none',
              transition: 'all 0.2s ease',
            }}
          >
            {state.tourActive ? 'Stop Tour' : 'Tour C3 Assistant'}
          </Button>
        </Tooltip>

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

        {/* Centre spacer — pushes right-side controls to the right */}
        <Box sx={{ flex: 1 }} />

        {/* ── Operational status block ───────────────────────────────────── */}
        {/* Replaces the old grey divider + C3 chip */}
        <Box sx={{
          display: 'flex', alignItems: 'stretch',
          height: 36,
          border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: 1,
          overflow: 'hidden',
        }}>

          {/* UTC clock */}
          <Box sx={{
            px: 1.5, display: 'flex', flexDirection: 'column',
            justifyContent: 'center', alignItems: 'center', minWidth: 96,
          }}>
            <Typography sx={{
              fontFamily: 'monospace', fontSize: '0.8rem', fontWeight: 700,
              letterSpacing: 1.2, color: 'rgba(255,255,255,0.92)', lineHeight: 1.25,
            }}>
              {utcTime}
            </Typography>
            <Typography sx={{
              fontSize: '0.56rem', color: 'rgba(255,255,255,0.42)',
              letterSpacing: 0.6, lineHeight: 1.3,
            }}>
              {utcDate} · UTC
            </Typography>
          </Box>

          <Box sx={{ width: '1px', background: 'rgba(255,255,255,0.1)', alignSelf: 'stretch' }} />

          {/* Vessels tracked */}
          <Tooltip title="Vessels of interest currently tracked">
            <Box sx={{
              px: 1.5, display: 'flex', flexDirection: 'column',
              justifyContent: 'center', alignItems: 'center', minWidth: 52, cursor: 'default',
            }}>
              <Typography sx={{ fontSize: '0.82rem', fontWeight: 700, color: '#29B6F6', lineHeight: 1.25 }}>
                {state.vessels.length}
              </Typography>
              <Typography sx={{
                fontSize: '0.55rem', color: 'rgba(255,255,255,0.4)',
                letterSpacing: 0.8, lineHeight: 1.3,
              }}>
                TRACKED
              </Typography>
            </Box>
          </Tooltip>

          <Box sx={{ width: '1px', background: 'rgba(255,255,255,0.1)', alignSelf: 'stretch' }} />

          {/* Threat level indicator */}
          <Tooltip title={
            criticalCount > 0
              ? `${criticalCount} vessel${criticalCount > 1 ? 's' : ''} at CRITICAL threat level`
              : highCount > 0
                ? `${highCount} vessel${highCount > 1 ? 's' : ''} at HIGH threat level`
                : 'No critical or high threats detected'
          }>
            <Box sx={{
              px: 1.5, display: 'flex', flexDirection: 'column',
              justifyContent: 'center', alignItems: 'center', minWidth: 58,
              cursor: 'default',
              background: threatColor !== '#66BB6A' ? `${threatColor}0d` : 'transparent',
            }}>
              <Typography sx={{ fontSize: '0.82rem', fontWeight: 700, color: threatColor, lineHeight: 1.25 }}>
                {threatValue > 0 ? threatValue : '—'}
              </Typography>
              <Typography sx={{
                fontSize: '0.55rem', color: threatColor,
                opacity: 0.75, letterSpacing: 0.8, lineHeight: 1.3, fontWeight: 600,
              }}>
                {threatLabel}
              </Typography>
            </Box>
          </Tooltip>

          <Box sx={{ width: '1px', background: 'rgba(255,255,255,0.1)', alignSelf: 'stretch' }} />

          {/* Area of Responsibility */}
          <Box sx={{
            px: 1.5, display: 'flex', flexDirection: 'column',
            justifyContent: 'center', alignItems: 'center',
          }}>
            <Typography sx={{
              fontSize: '0.65rem', fontWeight: 700,
              color: 'rgba(255,255,255,0.72)', letterSpacing: 0.4, lineHeight: 1.25,
            }}>
              SE ASIA
            </Typography>
            <Typography sx={{
              fontSize: '0.55rem', color: 'rgba(255,255,255,0.38)',
              letterSpacing: 0.8, lineHeight: 1.3,
            }}>
              AOR
            </Typography>
          </Box>

        </Box>

        {/* ── Alerts bell ───────────────────────────────────────────────── */}
        <Tooltip title={
          unacknowledged > 0
            ? `${unacknowledged} unacknowledged alert${unacknowledged > 1 ? 's' : ''}`
            : 'No unacknowledged alerts'
        }>
          <IconButton size="small" sx={{ color: 'rgba(255,255,255,0.85)' }}>
            <Badge badgeContent={unacknowledged || null} color="error">
              <NotificationsIcon fontSize="small" />
            </Badge>
          </IconButton>
        </Tooltip>

        {/* ── Dark mode toggle ──────────────────────────────────────────── */}
        <Tooltip title={state.darkMode ? 'Switch to light mode' : 'Switch to dark mode'}>
          <IconButton
            size="small"
            onClick={() => dispatch({ type: 'SET_DARK_MODE', payload: !state.darkMode })}
            sx={{ color: 'rgba(255,255,255,0.85)' }}
          >
            {state.darkMode ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
          </IconButton>
        </Tooltip>

        {/* ── Live indicator ────────────────────────────────────────────── */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
          <Box sx={{
            width: 7, height: 7, borderRadius: '50%', background: '#66BB6A',
            boxShadow: '0 0 6px #66BB6A', animation: 'pulse 2s infinite',
          }} />
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.68rem' }}>
            LIVE
          </Typography>
        </Box>
      </Toolbar>

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.45} }
      `}</style>
    </AppBar>
  );
}
