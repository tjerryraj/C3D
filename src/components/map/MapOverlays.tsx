import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Box, Paper, Typography, Chip, IconButton, Divider, Avatar,
  Button, Collapse, List, ListItem, ListItemText, Badge, Tooltip, LinearProgress,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import FilterListIcon from '@mui/icons-material/FilterList';
import DirectionsBoatIcon from '@mui/icons-material/DirectionsBoat';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import ManageSearchIcon from '@mui/icons-material/ManageSearch';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import NewReleasesIcon from '@mui/icons-material/NewReleases';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import CancelIcon from '@mui/icons-material/Cancel';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import { useApp } from '../../context/AppContext';
import type { ThreatLevel, IncidentType, C3Message } from '../../types';
import { flagImgUrl } from '../../utils/flagUtils';
import { backgroundVessels } from '../../data/backgroundVessels';
import { format, formatDistanceToNow } from 'date-fns';

const THREAT_COLOR: Record<ThreatLevel, string> = {
  none: '#78909C', low: '#66BB6A', medium: '#FFA726', high: '#EF5350', critical: '#B71C1C',
};


function FlagImage({ country, size = 28 }: { country: string; size?: number }) {
  const url = flagImgUrl(country);
  if (!url) return null;
  return (
    <Tooltip title={country} placement="top">
      <Box
        component="img"
        src={url}
        alt={country}
        sx={{
          width: size, height: 'auto',
          borderRadius: '3px',
          flexShrink: 0,
          boxShadow: '0 1px 3px rgba(0,0,0,0.35)',
          display: 'block',
        }}
      />
    </Tooltip>
  );
}

const INCIDENT_LABEL: Record<IncidentType, string> = {
  cable_interference: '⚡ Cable Interference',
  piracy: '🏴‍☠️ Piracy',
  armed_boarding: '⚔️ Armed Boarding',
  explosion: '💥 Explosion',
  collision: '💢 Collision',
  grounding: '⚓ Grounding',
};

// ── Draggable panel hook ──────────────────────────────────────────────────────
function useDraggable(defaultBottom = 16, defaultLeft = 16) {
  const [fixedPos, setFixedPos] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const onHandleMouseDown = useCallback((e: React.MouseEvent) => {
    // Don't drag if the user clicked a button/icon inside the header
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    const rect = panelRef.current?.getBoundingClientRect();
    if (!rect) return;
    const offsetX = e.clientX - rect.left;
    const offsetY = e.clientY - rect.top;
    setIsDragging(true);

    const onMove = (ev: MouseEvent) => {
      setFixedPos({ x: ev.clientX - offsetX, y: ev.clientY - offsetY });
    };
    const onUp = () => {
      setIsDragging(false);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }, []);

  // Sx to spread onto the Paper — fixed once dragged, absolute before
  const positionSx = fixedPos
    ? { position: 'fixed' as const, top: fixedPos.y, left: fixedPos.x, bottom: 'auto', right: 'auto' }
    : { position: 'absolute' as const, bottom: defaultBottom, left: defaultLeft };

  // Sx for the drag handle (header row)
  const handleSx = {
    cursor: isDragging ? 'grabbing' : 'grab',
    userSelect: 'none' as const,
  };

  return { panelRef, onHandleMouseDown, positionSx, handleSx, isDragging };
}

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

// ── Shared data row ───────────────────────────────────────────────────────────
function DataRow({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value || value === '—') return null;
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.3, gap: 1 }}>
      <Typography variant="caption" color="text.secondary" sx={{ minWidth: 72, flexShrink: 0, fontSize: '0.68rem' }}>
        {label}
      </Typography>
      <Typography variant="caption" fontWeight={500} sx={{ textAlign: 'right', fontSize: '0.7rem' }}>
        {value}
      </Typography>
    </Box>
  );
}

// ── Vessel Detail Panel (left side) — tracked VOI vessel ─────────────────────
export function VesselDetailPanel() {
  const { state, dispatch } = useApp();
  const vessel = state.vessels.find(v => v.id === state.selectedVesselId);
  const { panelRef, onHandleMouseDown, positionSx, handleSx, isDragging } = useDraggable(16, 16);
  if (!vessel) return null;

  const color = THREAT_COLOR[vessel.threatLevel];
  const topScenario = Object.entries(vessel.triggeredScenarios).sort((a, b) => b[1] - a[1])[0];
  const scenario = topScenario ? state.threatScenarios.find(s => s.id === topScenario[0]) : null;
  const aisColor = vessel.aisStatus === 'active' ? '#66BB6A' : vessel.aisStatus === 'dark' ? '#EF5350' : '#FF6F00';

  return (
    <Paper ref={panelRef} sx={{
      ...positionSx, zIndex: isDragging ? 1200 : 1100,
      width: 290, maxHeight: 'calc(100vh - 200px)', overflow: 'auto',
      background: theme => theme.palette.mode === 'dark' ? 'rgba(7,24,41,0.96)' : 'rgba(255,255,255,0.97)',
      backdropFilter: 'blur(12px)',
      border: `1px solid ${color}44`,
      borderTop: `3px solid ${color}`,
      userSelect: isDragging ? 'none' : 'auto',
    }}>
      <Box sx={{ p: 1.5 }}>

        {/* ── Header (drag handle) ─────────────────────────────────────── */}
        <Box onMouseDown={onHandleMouseDown}
          sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mb: 1, ...handleSx }}>
          <DirectionsBoatIcon sx={{ fontSize: 16, color, mt: 0.25, flexShrink: 0 }} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="subtitle2" fontWeight={700} sx={{ lineHeight: 1.2 }} noWrap>{vessel.name}</Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.67rem' }}>
              MMSI {vessel.mmsi} · IMO {vessel.imo}
            </Typography>
          </Box>
          {/* Flag picture — right of name */}
          <FlagImage country={vessel.flag} />
          <IconButton size="small" onClick={() => dispatch({ type: 'SET_SELECTED_VESSEL', payload: null })}
            sx={{ flexShrink: 0, mt: -0.25 }}>
            <CloseIcon sx={{ fontSize: 14 }} />
          </IconButton>
        </Box>

        {/* ── Status chips ─────────────────────────────────────────────── */}
        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 1.25 }}>
          <Chip label={vessel.threatLevel.toUpperCase()} size="small"
            sx={{ fontSize: '0.62rem', fontWeight: 700, height: 18, color, background: `${color}18`, border: `1px solid ${color}44` }} />
          <Chip label={`AIS ${vessel.aisStatus.toUpperCase()}`} size="small"
            sx={{ fontSize: '0.62rem', height: 18, color: aisColor, background: `${aisColor}18` }} />
          <Chip label={vessel.type} size="small"
            sx={{ fontSize: '0.62rem', height: 18, color: 'text.secondary', background: 'rgba(255,255,255,0.06)' }} />
          {vessel.sankctioned && (
            <Chip label="SANCTIONED" size="small" color="error" sx={{ fontSize: '0.62rem', height: 18, fontWeight: 700 }} />
          )}
        </Box>

        {/* ── Threat score bar ─────────────────────────────────────────── */}
        <Box sx={{ mb: 1 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.3 }}>
            <Typography variant="caption" fontWeight={700} sx={{ color, fontSize: '0.68rem' }}>Threat Score</Typography>
            <Typography variant="caption" fontWeight={700} sx={{ color, fontSize: '0.68rem' }}>{vessel.threatScore} pts</Typography>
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

        {/* ── Data rows ────────────────────────────────────────────────── */}
        <DataRow label="Type"         value={vessel.type} />
        <DataRow label="Speed"        value={`${vessel.speed} kn`} />
        <DataRow label="Course"       value={`${vessel.course}°`} />
        <DataRow label="Heading"      value={`${vessel.heading}°`} />
        <DataRow label="Draught"      value={`${vessel.draught} m`} />
        <DataRow label="Origin"       value={vessel.origin} />
        <DataRow label="Destination"  value={vessel.destination} />
        <DataRow label="ETA"          value={vessel.eta ? new Date(vessel.eta).toLocaleDateString() : null} />
        <DataRow label="Cargo"        value={vessel.cargo} />
        <DataRow label="Owner"        value={vessel.owner} />
        <DataRow label="Operator"     value={vessel.operator} />
        <DataRow label="Crew"         value={`${vessel.crewCount} · ${vessel.crewNationalities.join(', ')}`} />
        <DataRow label="Callsign"     value={vessel.callsign} />
        <DataRow label="Gross Tons"   value={`${vessel.grossTonnage.toLocaleString()} GT`} />
        <DataRow label="Year Built"   value={String(vessel.yearBuilt)} />

        {/* ── Active anomalies ─────────────────────────────────────────── */}
        {vessel.activeAnomalies.length > 0 && (
          <>
            <Divider sx={{ my: 1, opacity: 0.3 }} />
            <Typography variant="caption" color="text.secondary" fontWeight={600} display="block" mb={0.5}>
              Active Anomalies
            </Typography>
            <Box sx={{ display: 'flex', gap: 0.4, flexWrap: 'wrap' }}>
              {vessel.activeAnomalies.map(a => (
                <Chip key={a} label={a.replace('rule_', '').replace(/_/g, ' ')} size="small"
                  sx={{ fontSize: '0.58rem', height: 16, background: 'rgba(255,167,38,0.15)', color: '#FFA726' }} />
              ))}
            </Box>
          </>
        )}

        {/* ── Notes ────────────────────────────────────────────────────── */}
        {vessel.notes && (
          <>
            <Divider sx={{ my: 1, opacity: 0.3 }} />
            <Typography variant="caption" color="text.secondary"
              sx={{ fontStyle: 'italic', fontSize: '0.68rem', lineHeight: 1.5 }}>
              {vessel.notes}
            </Typography>
          </>
        )}

        {/* ── Footer ───────────────────────────────────────────────────── */}
        <Divider sx={{ my: 1, opacity: 0.3 }} />
        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.65rem' }}>
          Last seen {formatDistanceToNow(new Date(vessel.lastSeen), { addSuffix: true })} ·&nbsp;
          {vessel.position.lat.toFixed(3)}°N, {vessel.position.lon.toFixed(3)}°E
        </Typography>
      </Box>
    </Paper>
  );
}

// ── Background Vessel Detail Panel — general maritime traffic ─────────────────
export function BgVesselDetailPanel() {
  const { state, dispatch } = useApp();
  const vessel = backgroundVessels.find(v => v.mmsi === state.selectedBgVesselMmsi);
  const { panelRef, onHandleMouseDown, positionSx, handleSx, isDragging } = useDraggable(16, 16);
  if (!vessel) return null;

  const TYPE_ICON: Record<string, string> = {
    tanker: '🛢', container: '📦', bulk: '⚓', general: '🚢', fishing: '🎣',
  };

  return (
    <Paper ref={panelRef} sx={{
      ...positionSx, zIndex: isDragging ? 1200 : 1100,
      width: 290, maxHeight: 'calc(100vh - 200px)', overflow: 'auto',
      background: theme => theme.palette.mode === 'dark' ? 'rgba(7,24,41,0.96)' : 'rgba(255,255,255,0.97)',
      backdropFilter: 'blur(12px)',
      border: '1px solid rgba(41,182,246,0.25)',
      borderTop: '3px solid #29B6F6',
      userSelect: isDragging ? 'none' : 'auto',
    }}>
      <Box sx={{ p: 1.5 }}>

        {/* ── Header (drag handle) ─────────────────────────────────────── */}
        <Box onMouseDown={onHandleMouseDown}
          sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mb: 1, ...handleSx }}>
          <Typography sx={{ fontSize: 16, lineHeight: 1, mt: 0.25, flexShrink: 0 }}>
            {TYPE_ICON[vessel.type] ?? '🚢'}
          </Typography>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="subtitle2" fontWeight={700} sx={{ lineHeight: 1.2 }} noWrap>{vessel.name}</Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.67rem' }}>
              MMSI {vessel.mmsi}
            </Typography>
          </Box>
          {/* Flag picture — right of name */}
          <FlagImage country={vessel.flag} />
          <IconButton size="small" onClick={() => dispatch({ type: 'SET_SELECTED_BG_VESSEL', payload: null })}
            sx={{ flexShrink: 0, mt: -0.25 }}>
            <CloseIcon sx={{ fontSize: 14 }} />
          </IconButton>
        </Box>

        {/* ── Status chips ─────────────────────────────────────────────── */}
        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 1.25 }}>
          <Chip label="NORMAL" size="small"
            sx={{ fontSize: '0.62rem', fontWeight: 700, height: 18, color: '#66BB6A', background: 'rgba(102,187,106,0.15)', border: '1px solid rgba(102,187,106,0.3)' }} />
          <Chip label="AIS ACTIVE" size="small"
            sx={{ fontSize: '0.62rem', height: 18, color: '#66BB6A', background: 'rgba(102,187,106,0.12)' }} />
          <Chip label={vessel.type.toUpperCase()} size="small"
            sx={{ fontSize: '0.62rem', height: 18, color: '#29B6F6', background: 'rgba(41,182,246,0.1)' }} />
        </Box>

        {/* ── Threat score bar (NORMAL — always 0) ─────────────────────── */}
        <Box sx={{ mb: 1 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.3 }}>
            <Typography variant="caption" fontWeight={700} sx={{ color: '#66BB6A', fontSize: '0.68rem' }}>Threat Score</Typography>
            <Typography variant="caption" fontWeight={700} sx={{ color: '#66BB6A', fontSize: '0.68rem' }}>0 pts — Normal</Typography>
          </Box>
          <LinearProgress variant="determinate" value={0}
            sx={{ height: 5, borderRadius: 2.5, '& .MuiLinearProgress-bar': { background: '#66BB6A' }, background: 'rgba(255,255,255,0.1)' }} />
        </Box>

        <Divider sx={{ my: 1, opacity: 0.3 }} />

        {/* ── Data rows — same fields as tracked panel ─────────────────── */}
        <DataRow label="Type"         value={vessel.type.charAt(0).toUpperCase() + vessel.type.slice(1)} />
        <DataRow label="Speed"        value={`${vessel.speed} kn`} />
        <DataRow label="Course"       value={`${Math.round(vessel.course)}°`} />
        <DataRow label="Heading"      value="—" />
        <DataRow label="Draught"      value="—" />
        <DataRow label="Origin"       value="—" />
        <DataRow label="Destination"  value="—" />
        <DataRow label="Cargo"        value="—" />
        <DataRow label="Owner"        value="—" />
        <DataRow label="Operator"     value={vessel.company} />
        <DataRow label="Crew"         value="—" />
        <DataRow label="Callsign"     value="—" />
        <DataRow label="Gross Tons"   value="—" />
        <DataRow label="Year Built"   value="—" />

        {/* ── Footer ───────────────────────────────────────────────────── */}
        <Divider sx={{ my: 1, opacity: 0.3 }} />
        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.65rem' }}>
          {vessel.lat.toFixed(3)}°N, {vessel.lon.toFixed(3)}°E · Background traffic · Not under active monitoring
        </Typography>
      </Box>
    </Paper>
  );
}

// ── Alert Feed Panel (right side) ────────────────────────────────────────────
export function AlertFeedPanel() {
  const { state, dispatch, investigateAlert, focusInvestigation } = useApp();
  const [expanded, setExpanded] = useState(false);
  const { anomalyEvents, incidentEvents } = state;

  const allAlerts = [
    ...incidentEvents.map(e => ({ ...e, kind: 'incident' as const })),
    ...anomalyEvents.slice(0, 12).map(e => ({ ...e, kind: 'anomaly' as const })),
  ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 15);


  const dismiss = (alert: typeof allAlerts[0]) => {
    if (alert.kind === 'incident') {
      dispatch({ type: 'REMOVE_INCIDENT_EVENT', payload: alert.id });
    } else {
      dispatch({ type: 'REMOVE_ANOMALY_EVENT', payload: alert.id });
    }
  };

  const dismissAll = () => {
    dispatch({ type: 'CLEAR_ALL_ALERTS' });
  };

  // Tour: auto-expand the alert feed when the tour reaches the alert step (step 5)
  useEffect(() => {
    if (state.tourActive && state.tourStep === 5) setExpanded(true);
  }, [state.tourActive, state.tourStep]);

  return (
    <Paper data-tour-id="alert-feed" sx={{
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
          {allAlerts.length > 0 && (
            <Chip
              label={allAlerts.length}
              size="small"
              color="error"
              sx={{ height: 16, fontSize: '0.6rem', fontWeight: 700, minWidth: 16 }}
            />
          )}
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
          {allAlerts.length > 0 && (
            <Tooltip title="Dismiss all alerts">
              <IconButton size="small" onClick={dismissAll} sx={{ p: 0.4 }}>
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
                  onClick={() => dismiss(alert)}
                  sx={{
                    px: 1.5, py: 1,
                    background: 'rgba(255,167,38,0.05)',
                    cursor: 'pointer',
                    transition: 'background 0.15s',
                    '&:hover': { background: 'rgba(255,167,38,0.12)' },
                  }}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 0.5 }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, mb: 0.2 }}>
                        <Box sx={{
                          width: 5, height: 5, borderRadius: '50%',
                          background: '#FFA726', flexShrink: 0,
                          boxShadow: '0 0 4px #FFA726',
                          animation: 'pulse 2s infinite',
                        }} />
                        <Typography
                          variant="caption"
                          fontWeight={700}
                          sx={{ fontSize: '0.72rem', lineHeight: 1.2 }}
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
                          color: THREAT_COLOR[alert.severity as ThreatLevel],
                          background: `${THREAT_COLOR[alert.severity as ThreatLevel]}18`,
                        }}
                      />
                    </Box>
                  </Box>

                  {/* Bottom row: acknowledge hint + investigate button */}
                  {(() => {
                    const alreadyInvestigated = !!state.investigatedAlertIds[alert.id];
                    return (
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 0.6 }}>
                        <Typography variant="caption" sx={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.28)' }}>
                          Click to dismiss
                        </Typography>
                        {alreadyInvestigated ? (
                          <Tooltip title="Scroll to existing C3 investigation" placement="left">
                            <Button
                              size="small"
                              startIcon={<ManageSearchIcon sx={{ fontSize: 11 }} />}
                              onClick={e => {
                                e.stopPropagation();
                                focusInvestigation(alert.id);
                              }}
                              sx={{
                                fontSize: '0.6rem',
                                fontWeight: 700,
                                py: 0.2,
                                px: 0.75,
                                minWidth: 0,
                                lineHeight: 1.4,
                                color: '#66BB6A',
                                border: '1px solid rgba(102,187,106,0.35)',
                                borderRadius: 1,
                                background: 'rgba(102,187,106,0.08)',
                                textTransform: 'none',
                                letterSpacing: '0.02em',
                                '&:hover': {
                                  background: 'rgba(102,187,106,0.18)',
                                  border: '1px solid rgba(102,187,106,0.55)',
                                },
                              }}
                            >
                              View investigation
                            </Button>
                          </Tooltip>
                        ) : (
                          <Tooltip title="Ask C3 Assistant to investigate this alert" placement="left">
                            <Button
                              size="small"
                              startIcon={<AutoAwesomeIcon sx={{ fontSize: 11 }} />}
                              onClick={e => {
                                e.stopPropagation();
                                investigateAlert(alert.id, alert.kind);
                              }}
                              sx={{
                                fontSize: '0.6rem',
                                fontWeight: 700,
                                py: 0.2,
                                px: 0.75,
                                minWidth: 0,
                                lineHeight: 1.4,
                                color: '#29B6F6',
                                border: '1px solid rgba(41,182,246,0.3)',
                                borderRadius: 1,
                                background: 'rgba(41,182,246,0.07)',
                                textTransform: 'none',
                                letterSpacing: '0.02em',
                                '&:hover': {
                                  background: 'rgba(41,182,246,0.15)',
                                  border: '1px solid rgba(41,182,246,0.5)',
                                },
                              }}
                            >
                              Investigate
                            </Button>
                          </Tooltip>
                        )}
                      </Box>
                    );
                  })()}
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
    <Paper data-tour-id="c3-notification" sx={{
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

// ── Vessel Filter Widget ──────────────────────────────────────────────────────
export function VesselFilterWidget() {
  const { state, dispatch } = useApp();
  const { flags } = state.vesselFilters;
  if (flags.length === 0) return null;

  return (
    <Paper sx={{
      position: 'absolute',
      top: state.breakingNewsId ? 52 : 8,
      left: 8,
      zIndex: 1100,
      background: theme => theme.palette.mode === 'dark' ? 'rgba(7,24,41,0.96)' : 'rgba(255,255,255,0.97)',
      backdropFilter: 'blur(12px)',
      border: '1px solid rgba(41,182,246,0.3)',
      borderTop: '2px solid #29B6F6',
      maxWidth: 300,
    }}>
      <Box sx={{ px: 1.25, py: 0.85 }}>

        {/* Header row */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.75 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <FilterListIcon sx={{ fontSize: 13, color: '#29B6F6' }} />
            <Typography variant="caption" fontWeight={700}
              sx={{ fontSize: '0.68rem', letterSpacing: '0.06em', textTransform: 'uppercase', color: '#29B6F6' }}>
              Vessel Filters
            </Typography>
            <Chip label={flags.length} size="small"
              sx={{ height: 14, fontSize: '0.58rem', fontWeight: 700, minWidth: 14,
                    background: 'rgba(41,182,246,0.18)', color: '#29B6F6' }} />
          </Box>
          <Tooltip title="Clear all filters">
            <IconButton size="small" onClick={() => dispatch({ type: 'CLEAR_VESSEL_FILTERS' })} sx={{ p: 0.3 }}>
              <CloseIcon sx={{ fontSize: 13 }} />
            </IconButton>
          </Tooltip>
        </Box>

        {/* Flag chips */}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
          {flags.map(flag => {
            const url = flagImgUrl(flag);
            return (
              <Chip
                key={flag}
                label={flag}
                size="small"
                avatar={url
                  ? <Avatar src={url} alt={flag} sx={{ width: '18px !important', height: '13px !important', borderRadius: '2px !important' }} />
                  : undefined}
                onDelete={() => dispatch({ type: 'REMOVE_FLAG_FILTER', payload: flag })}
                sx={{
                  fontSize: '0.66rem',
                  height: 20,
                  background: 'rgba(41,182,246,0.1)',
                  border: '1px solid rgba(41,182,246,0.3)',
                  color: 'text.primary',
                  '& .MuiChip-deleteIcon': { fontSize: 13, color: 'rgba(255,255,255,0.5)', '&:hover': { color: '#EF5350' } },
                }}
              />
            );
          })}
        </Box>

        {/* Info line */}
        <Typography variant="caption" color="text.secondary"
          sx={{ fontSize: '0.62rem', display: 'block', mt: 0.75, lineHeight: 1.3 }}>
          Showing {flags.length === 1 ? 'this flag' : 'these flags'} only · all other vessels hidden
        </Typography>

      </Box>
    </Paper>
  );
}

// ── Map legend (bottom-left) ─────────────────────────────────────────────────
export function MapLegend() {
  const [open, setOpen] = useState(false);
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
