import { useState, useEffect, useRef } from 'react';
import {
  Box, Paper, Typography, Chip, IconButton, Divider, Avatar,
  Button, Collapse, List, ListItem, ListItemText, Badge, Tooltip, LinearProgress,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import DirectionsBoatIcon from '@mui/icons-material/DirectionsBoat';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import NewReleasesIcon from '@mui/icons-material/NewReleases';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import CancelIcon from '@mui/icons-material/Cancel';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import { useApp } from '../../context/AppContext';
import type { ThreatLevel, IncidentType, C3Message } from '../../types';
import { format, formatDistanceToNow } from 'date-fns';

const THREAT_COLOR: Record<ThreatLevel, string> = {
  none: '#78909C', low: '#66BB6A', medium: '#FFA726', high: '#EF5350', critical: '#B71C1C',
};
const INCIDENT_LABEL: Record<IncidentType, string> = {
  cable_interference: '⚡ Cable Interference',
  piracy: '🏴‍☠️ Piracy',
  armed_boarding: '⚔️ Armed Boarding',
  explosion: '💥 Explosion',
  collision: '💢 Collision',
  grounding: '⚓ Grounding',
};

// ── Breaking News Banner ─────────────────────────────────────────────────────
export function BreakingNewsBanner() {
  const { state, dispatch } = useApp();
  const article = state.newsArticles.find(a => a.id === state.breakingNewsId);
  if (!article) return null;

  return (
    <Box sx={{
      position: 'absolute', top: 0, left: 0, right: 0, zIndex: 1200,
      background: 'linear-gradient(90deg, #B71C1C 0%, #D32F2F 100%)',
      borderBottom: '2px solid #EF5350',
      display: 'flex', alignItems: 'center', gap: 1.5, px: 2, py: 0.75,
    }}>
      <NotificationsActiveIcon sx={{ fontSize: 18, color: '#fff', animation: 'pulse 1s infinite' }} />
      <Chip label="BREAKING" size="small" sx={{ background: 'rgba(255,255,255,0.2)', color: '#fff', fontWeight: 800, fontSize: '0.65rem', letterSpacing: '0.1em' }} />
      <Typography variant="caption" sx={{ color: '#fff', fontWeight: 700, flex: 1, fontSize: '0.8rem' }}>
        {article.title}
      </Typography>
      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.68rem', whiteSpace: 'nowrap' }}>
        {article.source} · {formatDistanceToNow(new Date(article.publishedAt), { addSuffix: true })}
      </Typography>
      <IconButton size="small" onClick={() => dispatch({ type: 'SET_BREAKING_NEWS', payload: null })} sx={{ color: 'rgba(255,255,255,0.7)', p: 0.5 }}>
        <CloseIcon fontSize="small" />
      </IconButton>
    </Box>
  );
}

// ── Vessel Detail Panel (left side) ─────────────────────────────────────────
export function VesselDetailPanel() {
  const { state, dispatch } = useApp();
  const vessel = state.vessels.find(v => v.id === state.selectedVesselId);
  if (!vessel) return null;

  const color = THREAT_COLOR[vessel.threatLevel];
  const topScenario = Object.entries(vessel.triggeredScenarios).sort((a, b) => b[1] - a[1])[0];
  const scenario = topScenario ? state.threatScenarios.find(s => s.id === topScenario[0]) : null;

  return (
    <Paper sx={{
      position: 'absolute', bottom: 16, left: 16, zIndex: 1100,
      width: 280, maxHeight: 'calc(100vh - 200px)', overflow: 'auto',
      background: theme => theme.palette.mode === 'dark' ? 'rgba(7,24,41,0.96)' : 'rgba(255,255,255,0.97)',
      backdropFilter: 'blur(12px)',
      border: `1px solid ${color}44`,
      borderTop: `3px solid ${color}`,
    }}>
      <Box sx={{ p: 1.5 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <DirectionsBoatIcon sx={{ fontSize: 16, color }} />
            <Box>
              <Typography variant="subtitle2" fontWeight={700} sx={{ lineHeight: 1.2 }}>{vessel.name}</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem' }}>{vessel.mmsi} · {vessel.imo}</Typography>
            </Box>
          </Box>
          <IconButton size="small" onClick={() => dispatch({ type: 'SET_SELECTED_VESSEL', payload: null })}>
            <CloseIcon sx={{ fontSize: 14 }} />
          </IconButton>
        </Box>

        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 1.5 }}>
          <Chip label={vessel.threatLevel.toUpperCase()} size="small"
            sx={{ fontSize: '0.62rem', fontWeight: 700, height: 18, color, background: `${color}18`, border: `1px solid ${color}44` }} />
          <Chip
            label={vessel.aisStatus.toUpperCase()}
            size="small"
            sx={{
              fontSize: '0.62rem', height: 18,
              color: vessel.aisStatus === 'active' ? '#66BB6A' : vessel.aisStatus === 'dark' ? '#EF5350' : '#FF6F00',
              background: vessel.aisStatus === 'active' ? 'rgba(102,187,106,0.15)' : vessel.aisStatus === 'dark' ? 'rgba(239,83,80,0.15)' : 'rgba(255,111,0,0.15)',
            }}
          />
          {vessel.sankctioned && <Chip label="SANCTIONED" size="small" color="error" sx={{ fontSize: '0.62rem', height: 18, fontWeight: 700 }} />}
        </Box>

        <Box sx={{ mb: 1 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.3 }}>
            <Typography variant="caption" fontWeight={700} sx={{ color }}>Threat Score</Typography>
            <Typography variant="caption" fontWeight={700} sx={{ color }}>{vessel.threatScore} pts</Typography>
          </Box>
          <LinearProgress variant="determinate" value={Math.min((vessel.threatScore / 150) * 100, 100)}
            sx={{ height: 5, borderRadius: 2.5, '& .MuiLinearProgress-bar': { background: color }, background: 'rgba(255,255,255,0.1)' }} />
        </Box>

        {scenario && (
          <Box sx={{ mb: 1, p: 0.75, borderRadius: 1, background: `${scenario.color}12`, border: `1px solid ${scenario.color}30` }}>
            <Typography variant="caption" sx={{ color: scenario.color, fontWeight: 700, fontSize: '0.68rem' }}>
              {scenario.icon} Primary: {scenario.name} ({topScenario[1]} pts)
            </Typography>
          </Box>
        )}

        <Divider sx={{ my: 1, opacity: 0.3 }} />

        {[
          ['Flag', vessel.flag], ['Type', vessel.type],
          ['Speed', `${vessel.speed} kn`], ['Course', `${vessel.course}°`],
          ['Origin → Dest', `${vessel.origin} → ${vessel.destination}`],
          ['Cargo', vessel.cargo], ['Draught', `${vessel.draught}m`],
          ['Owner', vessel.owner], ['Crew', `${vessel.crewCount} (${vessel.crewNationalities.join(', ')})`],
        ].map(([label, value]) => (
          <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.25, gap: 1 }}>
            <Typography variant="caption" color="text.secondary" sx={{ minWidth: 60, flexShrink: 0 }}>{label}</Typography>
            <Typography variant="caption" fontWeight={500} sx={{ textAlign: 'right', fontSize: '0.7rem' }}>{value}</Typography>
          </Box>
        ))}

        {vessel.activeAnomalies.length > 0 && (
          <>
            <Divider sx={{ my: 1, opacity: 0.3 }} />
            <Typography variant="caption" color="text.secondary" fontWeight={600} display="block" mb={0.5}>Active Anomalies</Typography>
            <Box sx={{ display: 'flex', gap: 0.4, flexWrap: 'wrap' }}>
              {vessel.activeAnomalies.map(a => (
                <Chip key={a} label={a.replace('rule_', '').replace(/_/g, ' ')} size="small"
                  sx={{ fontSize: '0.58rem', height: 16, background: 'rgba(255,167,38,0.15)', color: '#FFA726' }} />
              ))}
            </Box>
          </>
        )}

        {vessel.notes && (
          <>
            <Divider sx={{ my: 1, opacity: 0.3 }} />
            <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic', fontSize: '0.68rem', lineHeight: 1.5 }}>
              {vessel.notes}
            </Typography>
          </>
        )}

        <Divider sx={{ my: 1, opacity: 0.3 }} />
        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.65rem' }}>
          Last seen {formatDistanceToNow(new Date(vessel.lastSeen), { addSuffix: true })} ·&nbsp;
          {vessel.position.lat.toFixed(2)}°N, {vessel.position.lon.toFixed(2)}°E
        </Typography>
      </Box>
    </Paper>
  );
}

// ── Alert Feed Panel (right side) ────────────────────────────────────────────
export function AlertFeedPanel() {
  const { state, dispatch } = useApp();
  const [expanded, setExpanded] = useState(true);
  const { anomalyEvents, incidentEvents } = state;

  const allAlerts = [
    ...incidentEvents.map(e => ({ ...e, kind: 'incident' as const })),
    ...anomalyEvents.slice(0, 12).map(e => ({ ...e, kind: 'anomaly' as const })),
  ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 15);

  const unacked = allAlerts.filter(a => !a.acknowledged).length;

  const acknowledge = (alert: typeof allAlerts[0]) => {
    if (alert.acknowledged) return;
    if (alert.kind === 'incident') {
      dispatch({ type: 'ACKNOWLEDGE_INCIDENT', payload: alert.id });
    } else {
      dispatch({ type: 'ACKNOWLEDGE_ANOMALY', payload: alert.id });
    }
  };

  const acknowledgeAll = () => {
    allAlerts.forEach(alert => {
      if (!alert.acknowledged) acknowledge(alert);
    });
  };

  return (
    <Paper sx={{
      position: 'absolute', top: state.breakingNewsId ? 44 : 8, right: 8, zIndex: 1100,
      width: 300,
      background: theme => theme.palette.mode === 'dark' ? 'rgba(7,24,41,0.96)' : 'rgba(255,255,255,0.97)',
      backdropFilter: 'blur(12px)',
      border: '1px solid rgba(41,182,246,0.2)',
      maxHeight: 'calc(100vh - 120px)',
    }}>
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <Box sx={{
        px: 1.5, py: 1,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        borderBottom: '1px solid rgba(41,182,246,0.1)',
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <WarningAmberIcon sx={{ fontSize: 14, color: '#FFA726' }} />
          <Typography variant="caption" fontWeight={700}
            sx={{ letterSpacing: '0.06em', textTransform: 'uppercase', fontSize: '0.7rem' }}>
            Alert Feed
          </Typography>
          {unacked > 0 && (
            <Chip
              label={unacked}
              size="small"
              color="error"
              sx={{ height: 16, fontSize: '0.6rem', fontWeight: 700, minWidth: 16 }}
            />
          )}
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
          {unacked > 0 && (
            <Tooltip title="Acknowledge all">
              <IconButton size="small" onClick={acknowledgeAll} sx={{ p: 0.4 }}>
                <DoneAllIcon sx={{ fontSize: 13, color: '#66BB6A' }} />
              </IconButton>
            </Tooltip>
          )}
          <IconButton size="small" onClick={() => setExpanded(e => !e)} sx={{ p: 0.3 }}>
            {expanded ? <ExpandLessIcon sx={{ fontSize: 14 }} /> : <ExpandMoreIcon sx={{ fontSize: 14 }} />}
          </IconButton>
        </Box>
      </Box>

      <Collapse in={expanded}>
        {allAlerts.length === 0 ? (
          <Box sx={{ py: 3, textAlign: 'center' }}>
            <Typography variant="caption" color="text.secondary">
              No alerts. Start Demo Mode to simulate.
            </Typography>
          </Box>
        ) : (
          <Box sx={{ maxHeight: 'calc(100vh - 200px)', overflowY: 'auto' }}>
            {allAlerts.map((alert, idx) => (
              <Box key={alert.id}>
                {idx > 0 && <Divider sx={{ opacity: 0.15 }} />}
                <Box
                  onClick={() => acknowledge(alert)}
                  sx={{
                    px: 1.5, py: 1,
                    background: alert.acknowledged ? 'transparent' : 'rgba(255,167,38,0.05)',
                    cursor: alert.acknowledged ? 'default' : 'pointer',
                    transition: 'background 0.15s',
                    '&:hover': alert.acknowledged ? {} : {
                      background: 'rgba(255,167,38,0.12)',
                    },
                  }}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 0.5 }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, mb: 0.2 }}>
                        {alert.acknowledged ? (
                          <CheckCircleIcon sx={{ fontSize: 9, color: '#66BB6A', flexShrink: 0 }} />
                        ) : (
                          <Box sx={{
                            width: 5, height: 5, borderRadius: '50%',
                            background: '#FFA726', flexShrink: 0,
                            boxShadow: '0 0 4px #FFA726',
                            animation: 'pulse 2s infinite',
                          }} />
                        )}
                        <Typography
                          variant="caption"
                          fontWeight={700}
                          sx={{
                            fontSize: '0.72rem', lineHeight: 1.2,
                            color: alert.acknowledged ? 'text.secondary' : 'text.primary',
                          }}
                        >
                          {alert.kind === 'incident'
                            ? INCIDENT_LABEL[(alert as typeof incidentEvents[0]).type]
                            : (alert as typeof anomalyEvents[0]).ruleName}
                        </Typography>
                      </Box>
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.67rem', display: 'block' }}>
                        {alert.kind === 'incident'
                          ? (alert as typeof incidentEvents[0]).title
                          : (alert as typeof anomalyEvents[0]).vesselName}
                      </Typography>
                    </Box>

                    <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.62rem' }}>
                        {format(new Date(alert.timestamp), 'HH:mm:ss')}
                      </Typography>
                      <Chip
                        label={alert.severity.toUpperCase()}
                        size="small"
                        sx={{
                          display: 'block', fontSize: '0.55rem', height: 14, fontWeight: 700, mt: 0.3,
                          color: alert.acknowledged
                            ? 'text.disabled'
                            : THREAT_COLOR[alert.severity as ThreatLevel],
                          background: alert.acknowledged
                            ? 'rgba(255,255,255,0.06)'
                            : `${THREAT_COLOR[alert.severity as ThreatLevel]}18`,
                        }}
                      />
                    </Box>
                  </Box>

                  {/* Acknowledge hint — only on unacknowledged rows */}
                  {!alert.acknowledged && (
                    <Typography variant="caption" sx={{
                      fontSize: '0.6rem', color: 'rgba(255,255,255,0.28)',
                      display: 'block', mt: 0.4, textAlign: 'right',
                    }}>
                      Click to acknowledge
                    </Typography>
                  )}
                </Box>
              </Box>
            ))}
          </Box>
        )}
      </Collapse>
    </Paper>
  );
}

// ── Map Stats Strip (bottom center) ─────────────────────────────────────────
export function MapStatsStrip() {
  const { state } = useApp();
  const { vessels, anomalyEvents, incidentEvents } = state;
  const critical = vessels.filter(v => v.threatLevel === 'critical').length;
  const high = vessels.filter(v => v.threatLevel === 'high').length;
  const activeAnomalies = vessels.reduce((s, v) => s + v.activeAnomalies.length, 0);

  return (
    <Paper sx={{
      position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)',
      zIndex: 1100, px: 2, py: 0.75,
      background: theme => theme.palette.mode === 'dark' ? 'rgba(7,24,41,0.92)' : 'rgba(255,255,255,0.95)',
      backdropFilter: 'blur(8px)',
      border: '1px solid rgba(41,182,246,0.2)',
      display: 'flex', gap: 2.5, alignItems: 'center',
    }}>
      {[
        { label: 'Vessels', value: vessels.length, color: '#29B6F6' },
        { label: 'Critical', value: critical, color: '#B71C1C' },
        { label: 'High', value: high, color: '#EF5350' },
        { label: 'Anomalies', value: activeAnomalies, color: '#FFA726' },
        { label: 'Incidents', value: incidentEvents.length, color: '#FF6F00' },
      ].map(item => (
        <Box key={item.label} sx={{ textAlign: 'center' }}>
          <Typography variant="h6" sx={{ color: item.color, fontWeight: 800, lineHeight: 1, fontSize: '1.1rem' }}>{item.value}</Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.6rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{item.label}</Typography>
        </Box>
      ))}
      {state.demoRunning && (
        <>
          <Box sx={{ width: 1, height: 28, background: 'rgba(41,182,246,0.2)' }} />
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <Box sx={{ width: 7, height: 7, borderRadius: '50%', background: '#FFA726', animation: 'pulse 1.2s infinite' }} />
            <Typography variant="caption" sx={{ color: '#FFA726', fontWeight: 700, fontSize: '0.7rem' }}>
              DEMO {state.demoStep}/{demoTimeline.length}
            </Typography>
          </Box>
        </>
      )}
    </Paper>
  );
}

const demoTimeline = { length: 12 };

// ── C3 Notification Panel (bottom right) ────────────────────────────────────
export function C3NotificationPanel() {
  const { state, acceptRecommendation, rejectRecommendation } = useApp();
  const { c3Messages } = state;
  const [visible, setVisible] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const prevCountRef = useRef(0);

  const latestC3 = [...c3Messages].reverse().find(m => m.role === 'assistant');
  const hasPendingRecommendation = latestC3?.recommendation?.status === 'pending';

  useEffect(() => {
    if (c3Messages.length > prevCountRef.current) {
      const newest = c3Messages[c3Messages.length - 1];
      if (newest.role === 'assistant') {
        setVisible(true);
        setExpanded(true);
      }
    }
    prevCountRef.current = c3Messages.length;
  }, [c3Messages]);

  if (!visible || !latestC3) return null;

  const renderBold = (text: string) =>
    text.split(/(\*\*[^*]+\*\*)/g).map((p, i) =>
      p.startsWith('**') && p.endsWith('**')
        ? <strong key={i}>{p.slice(2, -2)}</strong>
        : p
    );

  // Truncate for the notification panel
  const preview = latestC3.content.substring(0, 220);

  return (
    <Paper sx={{
      position: 'absolute', bottom: 70, right: 8, zIndex: 1100,
      width: 340,
      background: theme => theme.palette.mode === 'dark' ? 'rgba(7,24,41,0.97)' : 'rgba(255,255,255,0.98)',
      backdropFilter: 'blur(12px)',
      border: '1px solid rgba(41,182,246,0.3)',
      borderLeft: '3px solid #29B6F6',
    }}>
      {/* Header */}
      <Box sx={{ px: 1.5, py: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(41,182,246,0.1)' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Avatar sx={{ width: 20, height: 20, background: 'linear-gradient(135deg,#1565C0,#0097A7)' }}>
            <AutoAwesomeIcon sx={{ fontSize: 12 }} />
          </Avatar>
          <Typography variant="caption" fontWeight={700} color="primary" sx={{ fontSize: '0.72rem' }}>C3 Assistant</Typography>
          {hasPendingRecommendation && (
            <Chip label="RECOMMENDATION" size="small" color="warning" sx={{ fontSize: '0.58rem', height: 14, fontWeight: 700 }} />
          )}
        </Box>
        <Box sx={{ display: 'flex', gap: 0.5 }}>
          <IconButton size="small" onClick={() => setExpanded(e => !e)} sx={{ p: 0.3 }}>
            {expanded ? <ExpandLessIcon sx={{ fontSize: 14 }} /> : <ExpandMoreIcon sx={{ fontSize: 14 }} />}
          </IconButton>
          <IconButton size="small" onClick={() => setVisible(false)} sx={{ p: 0.3 }}>
            <CloseIcon sx={{ fontSize: 14 }} />
          </IconButton>
        </Box>
      </Box>

      <Collapse in={expanded}>
        <Box sx={{ p: 1.5, maxHeight: 320, overflow: 'auto' }}>
          <Typography variant="caption" sx={{ lineHeight: 1.65, fontSize: '0.75rem', whiteSpace: 'pre-wrap', display: 'block' }}>
            {latestC3.content.split('\n').map((line, i) => (
              <span key={i}>{renderBold(line)}{'\n'}</span>
            ))}
          </Typography>
        </Box>

        {hasPendingRecommendation && latestC3.recommendation && (
          <>
            <Divider sx={{ opacity: 0.2 }} />
            <Box sx={{ p: 1.5, background: 'rgba(41,182,246,0.05)' }}>
              <Typography variant="caption" fontWeight={700} color="primary" display="block" mb={0.75}>
                {latestC3.recommendation.type === 'new_rule' ? '📋 NEW RULE' : latestC3.recommendation.type === 'modify_scenario' ? '🔧 SCENARIO MOD' : '🔍 NEW SCENARIO'}: {latestC3.recommendation.title}
              </Typography>
              {latestC3.recommendation.ruleLogic && (
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem', lineHeight: 1.5, display: 'block', mb: 1 }}>
                  <strong>Rule Logic:</strong> {latestC3.recommendation.ruleLogic.substring(0, 180)}…
                </Typography>
              )}
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  startIcon={<CheckCircleIcon />}
                  variant="contained"
                  color="success"
                  size="small"
                  onClick={() => { acceptRecommendation(latestC3.id, latestC3.recommendation); setVisible(false); }}
                  sx={{ fontSize: '0.68rem', fontWeight: 700, flex: 1 }}
                >
                  Accept
                </Button>
                <Button
                  startIcon={<CancelIcon />}
                  variant="outlined"
                  color="error"
                  size="small"
                  onClick={() => { rejectRecommendation(latestC3.id); setVisible(false); }}
                  sx={{ fontSize: '0.68rem', flex: 1 }}
                >
                  Reject
                </Button>
              </Box>
            </Box>
          </>
        )}

        <Box sx={{ px: 1.5, pb: 1, pt: 0.5 }}>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.62rem' }}>
            {format(new Date(latestC3.timestamp), 'HH:mm:ss')} · Full analysis in C3 Assistant →
          </Typography>
        </Box>
      </Collapse>

      {!expanded && hasPendingRecommendation && (
        <Box sx={{ px: 1.5, py: 0.75, display: 'flex', gap: 1 }}>
          <Button size="small" variant="contained" color="success"
            onClick={() => { acceptRecommendation(latestC3.id, latestC3.recommendation); setVisible(false); }}
            sx={{ fontSize: '0.65rem', fontWeight: 700, flex: 1, py: 0.3 }}>Accept</Button>
          <Button size="small" variant="outlined" color="error"
            onClick={() => { rejectRecommendation(latestC3.id); setVisible(false); }}
            sx={{ fontSize: '0.65rem', flex: 1, py: 0.3 }}>Reject</Button>
        </Box>
      )}
    </Paper>
  );
}

// ── Map legend (bottom-left) ─────────────────────────────────────────────────
export function MapLegend() {
  const [open, setOpen] = useState(true);
  return (
    <Paper sx={{
      position: 'absolute', bottom: 70, left: 8, zIndex: 1100,
      background: theme => theme.palette.mode === 'dark' ? 'rgba(7,24,41,0.92)' : 'rgba(255,255,255,0.95)',
      backdropFilter: 'blur(8px)',
      border: '1px solid rgba(41,182,246,0.15)',
      minWidth: 140,
    }}>
      <Box sx={{ px: 1.25, py: 0.75, display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={() => setOpen(o => !o)}>
        <Typography variant="caption" fontWeight={700} sx={{ textTransform: 'uppercase', fontSize: '0.65rem', letterSpacing: '0.08em' }}>Legend</Typography>
        {open ? <ExpandLessIcon sx={{ fontSize: 12 }} /> : <ExpandMoreIcon sx={{ fontSize: 12 }} />}
      </Box>
      <Collapse in={open}>
        <Box sx={{ px: 1.25, pb: 1 }}>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.6rem', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', mb: 0.5 }}>Vessels</Typography>
          {([['critical', '#B71C1C'], ['high', '#EF5350'], ['medium', '#FFA726'], ['low', '#66BB6A'], ['none', '#78909C']] as const).map(([level, color]) => (
            <Box key={level} sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.3 }}>
              <Box sx={{ width: 10, height: 10, background: color, clipPath: 'polygon(50% 0%, 30% 100%, 50% 75%, 70% 100%)', flexShrink: 0 }} />
              <Typography variant="caption" sx={{ fontSize: '0.65rem' }}>{level}</Typography>
            </Box>
          ))}
          <Divider sx={{ my: 0.75, opacity: 0.3 }} />
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.6rem', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', mb: 0.5 }}>Layers</Typography>
          {[
            { label: 'Cable routes', color: '#FFD54F', dash: true },
            { label: 'Shipping lane', color: '#29B6F6', dash: false },
            { label: 'Risk zone', color: '#EF5350', isArea: true },
          ].map(item => (
            <Box key={item.label} sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.3 }}>
              {item.isArea
                ? <Box sx={{ width: 12, height: 8, background: `${item.color}30`, border: `1px dashed ${item.color}`, flexShrink: 0 }} />
                : <Box sx={{ width: 16, height: 2, background: item.dash ? 'transparent' : item.color, borderTop: item.dash ? `2px dashed ${item.color}` : 'none', flexShrink: 0 }} />}
              <Typography variant="caption" sx={{ fontSize: '0.65rem' }}>{item.label}</Typography>
            </Box>
          ))}
          <Divider sx={{ my: 0.75, opacity: 0.3 }} />
          {[
            { label: 'Anomaly event', color: '#FFA726', dot: true },
            { label: 'Incident', color: '#D32F2F', dot: true },
          ].map(item => (
            <Box key={item.label} sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.3 }}>
              <Box sx={{ width: 10, height: 10, borderRadius: '50%', background: item.color, flexShrink: 0 }} />
              <Typography variant="caption" sx={{ fontSize: '0.65rem' }}>{item.label}</Typography>
            </Box>
          ))}
        </Box>
      </Collapse>
    </Paper>
  );
}
