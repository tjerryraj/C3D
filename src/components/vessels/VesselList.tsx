import { useState, useEffect } from 'react';
import {
  Box, Typography, Chip, Paper, Divider, Tab, Tabs, Stack,
  Avatar, LinearProgress, Card, CardContent, CardActionArea,
} from '@mui/material';
import DirectionsBoatIcon from '@mui/icons-material/DirectionsBoat';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import ArticleIcon from '@mui/icons-material/Article';
import GpsFixedIcon from '@mui/icons-material/GpsFixed';
import GppBadIcon from '@mui/icons-material/GppBad';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import SpeedIcon from '@mui/icons-material/Speed';
import { MapContainer, TileLayer, Polyline, CircleMarker, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { formatDistanceToNow, format } from 'date-fns';
import { useApp } from '../../context/AppContext';
import type { Vessel, ThreatLevel } from '../../types';

// ── Colour maps ───────────────────────────────────────────────────────────────
const THREAT_COLOR: Record<ThreatLevel, string> = {
  none: '#78909C', low: '#66BB6A', medium: '#FFA726', high: '#EF5350', critical: '#B71C1C',
};
const AIS_COLOR: Record<string, string> = {
  active: '#66BB6A', dark: '#EF5350', spoofed: '#B71C1C', irregular: '#FFA726',
};

// ── FitBounds helper ──────────────────────────────────────────────────────────
function FitBounds({ positions }: { positions: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length === 0) return;
    if (positions.length === 1) {
      map.setView(positions[0], 9);
      return;
    }
    map.fitBounds(L.latLngBounds(positions), { padding: [44, 44], maxZoom: 9 });
  }, [positions, map]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

// ── Track map (Leaflet) ───────────────────────────────────────────────────────
function TrackMap({ vessel }: { vessel: Vessel }) {
  const color = THREAT_COLOR[vessel.threatLevel];

  // Build ordered list: oldest history → newest history → current position
  const historyPoints: [number, number][] = vessel.history.map(
    h => [h.position.lat, h.position.lon],
  );
  const current: [number, number] = [vessel.position.lat, vessel.position.lon];
  const allPoints: [number, number][] = [...historyPoints, current];

  // Custom icon for current position
  const posIcon = L.divIcon({
    html: `
      <div style="
        position:relative;
        width:22px; height:22px;
        display:flex; align-items:center; justify-content:center;
      ">
        ${vessel.threatLevel === 'critical' || vessel.threatLevel === 'high' ? `
          <div style="
            position:absolute; width:34px; height:34px; border-radius:50%;
            border:2px solid ${color}; opacity:0.5;
            animation:ping 1.6s ease-out infinite;
            top:-6px; left:-6px;
          "></div>` : ''}
        <div style="
          width:14px; height:14px; border-radius:50%;
          background:${color}; border:2.5px solid #fff;
          box-shadow:0 0 8px ${color}99;
        "></div>
      </div>
      <style>
        @keyframes ping {
          0%   { transform:scale(0.8); opacity:0.6; }
          100% { transform:scale(1.8); opacity:0; }
        }
      </style>`,
    className: '',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });

  return (
    <Box sx={{ height: 320, borderRadius: 2, overflow: 'hidden', border: `1px solid ${color}33` }}>
      <MapContainer
        key={vessel.id}
        center={current}
        zoom={7}
        style={{ height: '100%', width: '100%' }}
        zoomControl={true}
        attributionControl={false}
      >
        <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
        <FitBounds positions={allPoints} />

        {/* Trail polyline */}
        {allPoints.length > 1 && (
          <Polyline
            positions={allPoints}
            pathOptions={{
              color,
              weight: 2.5,
              opacity: 0.75,
              dashArray: '8,5',
            }}
          />
        )}

        {/* History breadcrumb dots */}
        {historyPoints.map((pos, i) => (
          <CircleMarker
            key={i}
            center={pos}
            radius={3}
            pathOptions={{
              color,
              fillColor: '#1a1a1a',
              fillOpacity: 1,
              weight: 1.5,
              opacity: 0.6,
            }}
          />
        ))}

        {/* Current position */}
        <Marker position={current} icon={posIcon} />
      </MapContainer>
    </Box>
  );
}

// ── Left panel: single vessel card ────────────────────────────────────────────
function VesselCard({ vessel, selected, onClick }: {
  vessel: Vessel; selected: boolean; onClick: () => void;
}) {
  const color = THREAT_COLOR[vessel.threatLevel];
  return (
    <CardActionArea onClick={onClick} sx={{ borderRadius: 2 }}>
      <Box sx={{
        p: 1.5,
        borderRadius: 2,
        border: selected ? `1px solid ${color}66` : '1px solid rgba(255,255,255,0.07)',
        background: selected ? `${color}11` : 'rgba(255,255,255,0.02)',
        transition: 'all 0.15s ease',
        mb: 0.75,
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Threat level accent bar */}
        <Box sx={{
          position: 'absolute', left: 0, top: 0, bottom: 0,
          width: 3, background: color, borderRadius: '2px 0 0 2px',
        }} />

        <Box sx={{ pl: 0.75 }}>
          {/* Name + threat chip */}
          <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 0.5, mb: 0.5 }}>
            <Typography variant="body2" fontWeight={700} sx={{
              fontSize: '0.78rem', lineHeight: 1.25,
              color: selected ? '#fff' : 'rgba(255,255,255,0.9)',
            }}>
              {vessel.name}
            </Typography>
            <Chip
              label={vessel.threatLevel === 'none' ? 'NORMAL' : vessel.threatLevel.toUpperCase()}
              size="small"
              sx={{
                height: 16, fontSize: '0.58rem', fontWeight: 700, flexShrink: 0,
                background: `${color}22`, color, border: `1px solid ${color}44`,
              }}
            />
          </Box>

          {/* Type + flag */}
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.68rem', display: 'block', mb: 0.6 }}>
            {vessel.type} · {vessel.flag}
          </Typography>

          {/* AIS + speed row */}
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <Chip
              label={vessel.aisStatus.toUpperCase()}
              size="small"
              sx={{
                height: 15, fontSize: '0.57rem', fontWeight: 600,
                background: `${AIS_COLOR[vessel.aisStatus]}18`,
                color: AIS_COLOR[vessel.aisStatus],
              }}
            />
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem' }}>
              {vessel.speed} kn · {vessel.course}°
            </Typography>
            {vessel.activeAnomalies.length > 0 && (
              <Chip
                icon={<WarningAmberIcon sx={{ fontSize: '10px !important' }} />}
                label={vessel.activeAnomalies.length}
                size="small"
                sx={{
                  height: 15, fontSize: '0.57rem', fontWeight: 700, pl: 0.25,
                  background: 'rgba(255,167,38,0.15)', color: '#FFA726',
                  '& .MuiChip-icon': { color: '#FFA726', ml: '4px' },
                }}
              />
            )}
          </Box>

          {/* Threat score bar */}
          {vessel.threatScore > 0 && (
            <Box sx={{ mt: 0.75 }}>
              <LinearProgress
                variant="determinate"
                value={Math.min((vessel.threatScore / 150) * 100, 100)}
                sx={{
                  height: 2, borderRadius: 1,
                  background: 'rgba(255,255,255,0.07)',
                  '& .MuiLinearProgress-bar': { background: color },
                }}
              />
            </Box>
          )}
        </Box>
      </Box>
    </CardActionArea>
  );
}

// ── Detail panel tabs ─────────────────────────────────────────────────────────

function OverviewTab({ vessel }: { vessel: Vessel }) {
  const color = THREAT_COLOR[vessel.threatLevel];
  const rows = [
    ['IMO / MMSI', `${vessel.imo} · ${vessel.mmsi}`],
    ['Callsign', vessel.callsign],
    ['Flag', vessel.flag],
    ['Type', vessel.type],
    ['GT / Built', `${vessel.grossTonnage.toLocaleString()} GT · ${vessel.yearBuilt}`],
    ['Speed / Course', `${vessel.speed} kn · ${vessel.course}°`],
    ['Draught', `${vessel.draught} m`],
    ['Origin', vessel.origin || '—'],
    ['Destination', vessel.destination || '—'],
    ['ETA', vessel.eta ? format(new Date(vessel.eta), 'dd MMM HH:mm') : '—'],
    ['Cargo', vessel.cargo],
    ['Owner', vessel.owner],
    ['Operator', vessel.operator],
    ['Crew', `${vessel.crewCount} · ${vessel.crewNationalities.join(', ')}`],
    ['Last Seen', formatDistanceToNow(new Date(vessel.lastSeen), { addSuffix: true })],
  ] as [string, string][];

  return (
    <Box>
      {/* Status chips */}
      <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mb: 1.5 }}>
        <Chip label={`THREAT: ${vessel.threatLevel.toUpperCase()}`} size="small"
          sx={{ fontWeight: 700, fontSize: '0.68rem', background: `${color}22`, color, border: `1px solid ${color}44` }} />
        <Chip label={`AIS: ${vessel.aisStatus.toUpperCase()}`} size="small"
          sx={{ fontWeight: 600, fontSize: '0.68rem', background: `${AIS_COLOR[vessel.aisStatus]}18`, color: AIS_COLOR[vessel.aisStatus] }} />
        <Chip label={`SCORE: ${vessel.threatScore}`} size="small"
          sx={{ fontWeight: 700, fontSize: '0.68rem', background: `${color}22`, color }} />
        {vessel.sankctioned && (
          <Chip icon={<GppBadIcon sx={{ fontSize: '12px !important' }} />} label="SANCTIONED" size="small"
            sx={{ fontWeight: 700, fontSize: '0.68rem', background: 'rgba(239,83,80,0.15)', color: '#EF5350', '& .MuiChip-icon': { color: '#EF5350' } }} />
        )}
      </Box>

      {/* Info grid */}
      <Box sx={{
        display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0,
        border: '1px solid rgba(255,255,255,0.07)', borderRadius: 1, overflow: 'hidden',
      }}>
        {rows.map(([label, value], i) => (
          <Box key={label} sx={{
            px: 1.25, py: 0.6,
            background: i % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'transparent',
            borderBottom: i < rows.length - 2 ? '1px solid rgba(255,255,255,0.04)' : 'none',
            gridColumn: label === 'Crew' || label === 'Owner' || label === 'Operator' ? 'span 2' : undefined,
          }}>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.38)', fontSize: '0.62rem', display: 'block' }}>
              {label}
            </Typography>
            <Typography variant="caption" sx={{ fontWeight: 500, fontSize: '0.72rem' }}>
              {value}
            </Typography>
          </Box>
        ))}
      </Box>

      {/* Notes */}
      {vessel.notes && (
        <Box sx={{ mt: 1.5, p: 1.25, borderRadius: 1, background: 'rgba(255,167,38,0.06)', border: '1px solid rgba(255,167,38,0.2)' }}>
          <Typography variant="caption" sx={{ color: '#FFA726', fontSize: '0.68rem', display: 'block', mb: 0.25, fontWeight: 700 }}>
            ANALYST NOTES
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.72rem', lineHeight: 1.6 }}>
            {vessel.notes}
          </Typography>
        </Box>
      )}
    </Box>
  );
}

function AnomaliesTab({ vessel }: { vessel: Vessel }) {
  const { state } = useApp();

  const triggeredRules = state.anomalyRules.filter(r =>
    vessel.activeAnomalies.includes(r.id),
  );

  if (triggeredRules.length === 0) {
    return (
      <Box sx={{ py: 4, textAlign: 'center' }}>
        <GpsFixedIcon sx={{ fontSize: 32, color: 'rgba(255,255,255,0.15)', mb: 1 }} />
        <Typography variant="body2" color="text.disabled">No anomaly rules triggered</Typography>
      </Box>
    );
  }

  const CATEGORY_COLOR: Record<string, string> = {
    movement: '#29B6F6', identity: '#EF5350', operational: '#FFA726',
    cargo: '#AB47BC', crew: '#FF7043', association: '#EC407A', infrastructure: '#EF5350',
  };

  return (
    <Stack spacing={1}>
      {triggeredRules.map(rule => {
        const cc = CATEGORY_COLOR[rule.category] ?? '#78909C';
        return (
          <Box key={rule.id} sx={{
            p: 1.25, borderRadius: 1,
            border: `1px solid ${cc}33`,
            background: `${cc}08`,
          }}>
            <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1, mb: 0.5 }}>
              <Typography variant="caption" fontWeight={700} sx={{ fontSize: '0.75rem' }}>
                {rule.name}
              </Typography>
              <Box sx={{ display: 'flex', gap: 0.5, flexShrink: 0 }}>
                <Chip label={rule.category} size="small"
                  sx={{ height: 15, fontSize: '0.57rem', background: `${cc}22`, color: cc }} />
                <Chip label={`+${rule.weight} pts`} size="small"
                  sx={{ height: 15, fontSize: '0.57rem', background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.7)' }} />
              </Box>
            </Box>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.7rem', lineHeight: 1.5 }}>
              {rule.description}
            </Typography>
          </Box>
        );
      })}

      {/* Scenarios triggered */}
      {Object.keys(vessel.triggeredScenarios).length > 0 && (
        <>
          <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)', my: 0.5 }} />
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.35)', fontWeight: 600, fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.06em', px: 0.25 }}>
            Triggered Threat Scenarios
          </Typography>
          {Object.entries(vessel.triggeredScenarios).map(([scenarioId, score]) => {
            const scenario = state.threatScenarios.find(s => s.id === scenarioId);
            return (
              <Box key={scenarioId} sx={{
                p: 1, borderRadius: 1,
                border: `1px solid ${scenario?.color ?? '#78909C'}33`,
                background: `${scenario?.color ?? '#78909C'}08`,
                display: 'flex', alignItems: 'center', gap: 1,
              }}>
                <Typography sx={{ fontSize: '1rem' }}>{scenario?.icon ?? '⚠️'}</Typography>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="caption" fontWeight={700} sx={{ fontSize: '0.72rem', display: 'block' }}>
                    {scenario?.name ?? scenarioId}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.65rem' }}>
                    Composite score: {score} pts
                  </Typography>
                </Box>
              </Box>
            );
          })}
        </>
      )}
    </Stack>
  );
}

function NewsTab({ vessel }: { vessel: Vessel }) {
  const { state } = useApp();

  const relatedNews = state.newsArticles.filter(article => {
    // Direct vessel ID reference
    if (article.relatedVesselIds?.includes(vessel.id)) return true;
    // Scenario overlap
    const scenarioMatch = Object.keys(vessel.triggeredScenarios).some(s =>
      article.relatedScenarios.includes(s),
    );
    // Name mention in text
    const nameMatch = [article.title, article.excerpt, article.c3Summary]
      .some(t => t.toLowerCase().includes(vessel.name.toLowerCase()));
    return scenarioMatch || nameMatch;
  });

  if (relatedNews.length === 0) {
    return (
      <Box sx={{ py: 4, textAlign: 'center' }}>
        <ArticleIcon sx={{ fontSize: 32, color: 'rgba(255,255,255,0.15)', mb: 1 }} />
        <Typography variant="body2" color="text.disabled">No related intelligence articles</Typography>
      </Box>
    );
  }

  const REL_COLOR = { high: '#EF5350', medium: '#FFA726', low: '#78909C' };

  return (
    <Stack spacing={1}>
      {relatedNews.map(article => {
        const rc = REL_COLOR[article.relevance];
        return (
          <Box key={article.id} sx={{
            p: 1.25, borderRadius: 1,
            border: `1px solid ${rc}2a`,
            background: article.breaking ? 'rgba(239,83,80,0.06)' : 'rgba(255,255,255,0.02)',
          }}>
            <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mb: 0.6 }}>
              {article.breaking && (
                <Chip label="BREAKING" size="small" sx={{ height: 14, fontSize: '0.56rem', fontWeight: 800, background: 'rgba(239,83,80,0.25)', color: '#EF5350' }} />
              )}
              <Chip label={article.relevance.toUpperCase()} size="small"
                sx={{ height: 14, fontSize: '0.56rem', fontWeight: 700, background: `${rc}22`, color: rc }} />
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.62rem', alignSelf: 'center' }}>
                {article.source}
              </Typography>
            </Box>
            <Typography variant="caption" fontWeight={700} sx={{ fontSize: '0.75rem', display: 'block', mb: 0.5, lineHeight: 1.4 }}>
              {article.title}
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.7rem', lineHeight: 1.5 }}>
              {article.excerpt}
            </Typography>
            {article.c3Summary && (
              <Box sx={{ mt: 0.75, p: 0.875, borderRadius: 1, background: 'rgba(41,182,246,0.06)', border: '1px solid rgba(41,182,246,0.15)' }}>
                <Typography variant="caption" sx={{ color: '#29B6F6', fontWeight: 700, fontSize: '0.6rem', display: 'block', mb: 0.25 }}>
                  C3 ASSISTANT ANALYSIS
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.68rem', lineHeight: 1.5 }}>
                  {article.c3Summary.split('\n').map((line, i) => (
                    <span key={i}>
                      {line.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
                        part.startsWith('**') && part.endsWith('**')
                          ? <strong key={j} style={{ color: 'rgba(255,255,255,0.85)' }}>{part.slice(2, -2)}</strong>
                          : part,
                      )}
                      {i < article.c3Summary.split('\n').length - 1 && <br />}
                    </span>
                  ))}
                </Typography>
              </Box>
            )}
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.25)', fontSize: '0.62rem', display: 'block', mt: 0.5 }}>
              {formatDistanceToNow(new Date(article.publishedAt), { addSuffix: true })}
            </Typography>
          </Box>
        );
      })}
    </Stack>
  );
}

// ── Empty state ───────────────────────────────────────────────────────────────
function EmptyState() {
  return (
    <Box sx={{
      minHeight: 400, display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', gap: 2,
      color: 'rgba(255,255,255,0.2)',
    }}>
      <DirectionsBoatIcon sx={{ fontSize: 52 }} />
      <Typography variant="body2" textAlign="center" sx={{ maxWidth: 220, lineHeight: 1.6 }}>
        Select a vessel from the list to view its track, anomalies, and related intelligence
      </Typography>
    </Box>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function VesselList() {
  const { state } = useApp();
  const { vessels } = state;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState(0);

  const sorted = [...vessels].sort((a, b) => b.threatScore - a.threatScore);
  const vessel = vessels.find(v => v.id === selectedId) ?? null;

  // Auto-select highest threat vessel on first render
  useEffect(() => {
    if (!selectedId && sorted.length > 0) setSelectedId(sorted[0].id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Reset tab when switching vessels
  useEffect(() => { setTab(0); }, [selectedId]);

  const anomalyCount = vessel
    ? state.anomalyRules.filter(r => vessel.activeAnomalies.includes(r.id)).length
    : 0;
  const newsCount = vessel
    ? state.newsArticles.filter(a =>
        a.relatedVesselIds?.includes(vessel.id) ||
        Object.keys(vessel.triggeredScenarios).some(s => a.relatedScenarios.includes(s)) ||
        [a.title, a.excerpt, a.c3Summary].some(t => t.toLowerCase().includes(vessel.name.toLowerCase())),
      ).length
    : 0;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 96px)', overflow: 'hidden', gap: 0 }}>
      {/* ── Page header ── */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexShrink: 0 }}>
        <Box>
          <Typography variant="h5" fontWeight={700}>Vessel of Interest Tracker</Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)' }}>
            {vessels.length} vessels under surveillance
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 0.75 }}>
          {(['critical', 'high', 'medium', 'low', 'none'] as ThreatLevel[]).map(level => {
            const count = vessels.filter(v => v.threatLevel === level).length;
            if (count === 0) return null;
            const c = THREAT_COLOR[level];
            return (
              <Chip key={level}
                label={`${level === 'none' ? 'Normal' : level.toUpperCase()} ${count}`}
                size="small"
                sx={{ fontSize: '0.68rem', fontWeight: 600, background: `${c}18`, color: c, border: `1px solid ${c}33` }}
              />
            );
          })}
        </Box>
      </Box>

      {/* ── Main split layout ── */}
      <Box sx={{ display: 'flex', gap: 2, flex: 1, minHeight: 0 }}>

        {/* ── Left: vessel list ── */}
        <Box sx={{
          width: 270, flexShrink: 0,
          overflowY: 'auto',
          pr: 0.5,
          '&::-webkit-scrollbar': { width: 4 },
          '&::-webkit-scrollbar-thumb': { background: 'rgba(255,255,255,0.1)', borderRadius: 2 },
        }}>
          <Typography variant="caption" sx={{
            color: 'rgba(255,255,255,0.3)', fontWeight: 700, fontSize: '0.62rem',
            textTransform: 'uppercase', letterSpacing: '0.08em',
            display: 'block', mb: 1, px: 0.25,
          }}>
            Tracked Vessels — sorted by threat
          </Typography>
          {sorted.map(v => (
            <VesselCard
              key={v.id}
              vessel={v}
              selected={v.id === selectedId}
              onClick={() => setSelectedId(v.id)}
            />
          ))}
        </Box>

        {/* ── Right: detail panel ── */}
        {/* Scroll container: plain block with overflowY — no flex so scroll engages correctly */}
        <Box sx={{
          flex: 1, minWidth: 0,
          overflowY: 'auto',
          '&::-webkit-scrollbar': { width: 4 },
          '&::-webkit-scrollbar-thumb': { background: 'rgba(255,255,255,0.1)', borderRadius: 2 },
        }}>
          {vessel ? (
            /* Inner layout box — flex column sizes to content; outer box scrolls the overflow */
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {/* Vessel name header */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Avatar sx={{
                  width: 40, height: 40,
                  background: `${THREAT_COLOR[vessel.threatLevel]}22`,
                  border: `1px solid ${THREAT_COLOR[vessel.threatLevel]}55`,
                }}>
                  <DirectionsBoatIcon sx={{ fontSize: 20, color: THREAT_COLOR[vessel.threatLevel] }} />
                </Avatar>
                <Box sx={{ flex: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography variant="h6" fontWeight={800} sx={{ lineHeight: 1.2 }}>
                      {vessel.name}
                    </Typography>
                    {vessel.sankctioned && (
                      <GppBadIcon sx={{ fontSize: 18, color: '#EF5350' }} />
                    )}
                  </Box>
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)' }}>
                    {vessel.type} · {vessel.flag} · {vessel.imo}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                  <AccessTimeIcon sx={{ fontSize: 13, color: 'rgba(255,255,255,0.3)' }} />
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.68rem' }}>
                    {formatDistanceToNow(new Date(vessel.lastSeen), { addSuffix: true })}
                  </Typography>
                  <SpeedIcon sx={{ fontSize: 13, color: 'rgba(255,255,255,0.3)', ml: 0.5 }} />
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.68rem' }}>
                    {vessel.speed} kn
                  </Typography>
                </Box>
              </Box>

              {/* Track map */}
              <TrackMap vessel={vessel} />

              {/* Tabs */}
              <Paper sx={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 2, overflow: 'hidden' }}>
                <Tabs
                  value={tab}
                  onChange={(_, v) => setTab(v)}
                  sx={{
                    minHeight: 40, borderBottom: '1px solid rgba(255,255,255,0.07)',
                    '& .MuiTab-root': { minHeight: 40, fontSize: '0.75rem', textTransform: 'none', fontWeight: 600 },
                    '& .MuiTabs-indicator': { background: '#29B6F6' },
                  }}
                >
                  <Tab label="Overview" />
                  <Tab
                    label={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
                        Anomalies
                        {anomalyCount > 0 && (
                          <Chip label={anomalyCount} size="small"
                            sx={{ height: 15, fontSize: '0.57rem', fontWeight: 700, background: 'rgba(255,167,38,0.2)', color: '#FFA726', minWidth: 18 }} />
                        )}
                      </Box>
                    }
                  />
                  <Tab
                    label={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
                        Intelligence
                        {newsCount > 0 && (
                          <Chip label={newsCount} size="small"
                            sx={{ height: 15, fontSize: '0.57rem', fontWeight: 700, background: 'rgba(41,182,246,0.2)', color: '#29B6F6', minWidth: 18 }} />
                        )}
                      </Box>
                    }
                  />
                </Tabs>

                <Box sx={{ p: 1.5 }}>
                  {tab === 0 && <OverviewTab vessel={vessel} />}
                  {tab === 1 && <AnomaliesTab vessel={vessel} />}
                  {tab === 2 && <NewsTab vessel={vessel} />}
                </Box>
              </Paper>
            </Box>
          ) : (
            <EmptyState />
          )}
        </Box>
      </Box>
    </Box>
  );
}
