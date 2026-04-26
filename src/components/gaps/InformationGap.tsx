import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Box, Chip, Typography, LinearProgress,
  IconButton, Tooltip, alpha,
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import DirectionsBoatIcon from '@mui/icons-material/DirectionsBoat';
import GpsOffIcon from '@mui/icons-material/GpsOff';
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined';
import LanIcon from '@mui/icons-material/Lan';
import PlaylistAddCheckIcon from '@mui/icons-material/PlaylistAddCheck';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';
import { useApp } from '../../context/AppContext';
import { formatDistanceToNow, format } from 'date-fns';
import {
  buildGaps, PRIORITY_ORDER, CATEGORY_LABEL,
  type InfoGap, type GapPriority, type GapCategory,
} from '../../data/mockGaps';

// ── Colour maps ───────────────────────────────────────────────────────────────
const PRIORITY_COLOR: Record<GapPriority, string> = {
  critical: '#EF5350',
  high:     '#FF8F00',
  medium:   '#FFA726',
  low:      '#78909C',
};

const PRIORITY_BG: Record<GapPriority, string> = {
  critical: 'rgba(239,83,80,0.13)',
  high:     'rgba(255,143,0,0.11)',
  medium:   'rgba(255,167,38,0.10)',
  low:      'rgba(120,144,156,0.08)',
};

const CATEGORY_COLOR: Record<GapCategory, string> = {
  vessel_intel:   '#29B6F6',
  ais_gap:        '#EF5350',
  news_followup:  '#CE93D8',
  infrastructure: '#FFD54F',
  collection_req: '#80CBC4',
};

const CATEGORY_ICON: Record<GapCategory, React.ReactNode> = {
  vessel_intel:   <DirectionsBoatIcon   sx={{ fontSize: 11 }} />,
  ais_gap:        <GpsOffIcon           sx={{ fontSize: 11 }} />,
  news_followup:  <ArticleOutlinedIcon  sx={{ fontSize: 11 }} />,
  infrastructure: <LanIcon              sx={{ fontSize: 11 }} />,
  collection_req: <PlaylistAddCheckIcon sx={{ fontSize: 11 }} />,
};

const ALL_CATS: GapCategory[] = [
  'vessel_intel', 'ais_gap', 'news_followup', 'infrastructure', 'collection_req',
];

// ── Small helpers ─────────────────────────────────────────────────────────────
function PriorityBadge({ p }: { p: GapPriority }) {
  return (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        px: '6px',
        height: 18,
        borderRadius: '4px',
        background: PRIORITY_BG[p],
        border: `1px solid ${alpha(PRIORITY_COLOR[p], 0.45)}`,
        flexShrink: 0,
      }}
    >
      <Typography sx={{ fontSize: 9, fontWeight: 800, color: PRIORITY_COLOR[p], letterSpacing: '0.07em' }}>
        {p.toUpperCase()}
      </Typography>
    </Box>
  );
}

function CategoryTag({ c }: { c: GapCategory }) {
  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: '3px', flexShrink: 0 }}>
      <Box sx={{ color: CATEGORY_COLOR[c], display: 'flex', alignItems: 'center' }}>
        {CATEGORY_ICON[c]}
      </Box>
      <Typography sx={{ fontSize: 10, color: CATEGORY_COLOR[c], fontWeight: 500 }}>
        {CATEGORY_LABEL[c]}
      </Typography>
    </Box>
  );
}

// ── Gap list card ─────────────────────────────────────────────────────────────
interface GapCardProps {
  gap: InfoGap;
  selected: boolean;
  onSelect: () => void;
  onAcknowledge: (e: React.MouseEvent) => void;
}

function GapCard({ gap, selected, onSelect, onAcknowledge }: GapCardProps) {
  return (
    <Box
      onClick={onSelect}
      sx={{
        px: 1.5, py: 1.25,
        cursor: 'pointer',
        borderLeft: `3px solid ${selected ? PRIORITY_COLOR[gap.priority] : 'transparent'}`,
        background: selected
          ? alpha(PRIORITY_COLOR[gap.priority], 0.08)
          : gap.acknowledged
            ? 'transparent'
            : 'transparent',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
        opacity: gap.acknowledged ? 0.45 : 1,
        transition: 'background 0.15s, border-color 0.15s',
        '&:hover': {
          background: selected
            ? alpha(PRIORITY_COLOR[gap.priority], 0.1)
            : 'rgba(255,255,255,0.04)',
        },
      }}
    >
      {/* Top row: priority + category */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.6 }}>
        <PriorityBadge p={gap.priority} />
        <CategoryTag c={gap.category} />
        <Box sx={{ flex: 1 }} />
        {gap.acknowledged && (
          <CheckCircleIcon sx={{ fontSize: 13, color: '#66BB6A' }} />
        )}
      </Box>

      {/* Title */}
      <Typography sx={{
        fontSize: 12, fontWeight: 600, color: gap.acknowledged ? 'rgba(255,255,255,0.5)' : '#E8F4FD',
        lineHeight: 1.35, mb: 0.5,
      }}>
        {gap.title}
      </Typography>

      {/* Summary */}
      <Typography sx={{
        fontSize: 10.5, color: 'rgba(255,255,255,0.45)', lineHeight: 1.4,
        display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
      }}>
        {gap.summary}
      </Typography>

      {/* Bottom row: time + ack button */}
      <Box sx={{ display: 'flex', alignItems: 'center', mt: 0.75, gap: 0.5 }}>
        <Typography sx={{ fontSize: 9.5, color: 'rgba(255,255,255,0.3)', flex: 1 }}>
          Detected {formatDistanceToNow(gap.detectedAt, { addSuffix: true })}
        </Typography>
        <Tooltip title={gap.acknowledged ? 'Reopen gap' : 'Mark as collected'} placement="top">
          <IconButton
            size="small"
            onClick={onAcknowledge}
            sx={{
              p: '2px',
              color: gap.acknowledged ? '#66BB6A' : 'rgba(255,255,255,0.25)',
              '&:hover': { color: gap.acknowledged ? '#EF5350' : '#66BB6A' },
            }}
          >
            {gap.acknowledged
              ? <CheckCircleIcon sx={{ fontSize: 14 }} />
              : <CheckCircleOutlineIcon sx={{ fontSize: 14 }} />}
          </IconButton>
        </Tooltip>
        {selected && (
          <ArrowForwardIosIcon sx={{ fontSize: 10, color: PRIORITY_COLOR[gap.priority], ml: 0.25 }} />
        )}
      </Box>
    </Box>
  );
}

// ── Gap detail panel ──────────────────────────────────────────────────────────
interface GapDetailProps {
  gap: InfoGap;
  onAcknowledge: () => void;
  onNavigateVessel: (id: string) => void;
}

function GapDetail({ gap, onAcknowledge, onNavigateVessel }: GapDetailProps) {
  const paragraphs = gap.c3Analysis.split('\n\n').filter(Boolean);

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Detail header */}
      <Box sx={{
        px: 3, pt: 2.5, pb: 2,
        borderBottom: '1px solid rgba(255,255,255,0.07)',
        flexShrink: 0,
        background: alpha(PRIORITY_COLOR[gap.priority], 0.06),
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <PriorityBadge p={gap.priority} />
          <CategoryTag c={gap.category} />
          {gap.acknowledged && (
            <Chip
              icon={<CheckCircleIcon sx={{ fontSize: 12, color: '#66BB6A !important' }} />}
              label="Collected"
              size="small"
              sx={{
                height: 18, fontSize: 9, fontWeight: 700, letterSpacing: '0.05em',
                background: 'rgba(102,187,106,0.12)',
                border: '1px solid rgba(102,187,106,0.35)',
                color: '#66BB6A',
              }}
            />
          )}
        </Box>
        <Typography sx={{ fontSize: 14, fontWeight: 700, color: '#E8F4FD', lineHeight: 1.35, mb: 0.5 }}>
          {gap.title}
        </Typography>
        <Typography sx={{ fontSize: 10, color: 'rgba(255,255,255,0.38)' }}>
          Detected {format(gap.detectedAt, 'dd MMM yyyy HH:mm')} ·{' '}
          {formatDistanceToNow(gap.detectedAt, { addSuffix: true })}
        </Typography>
      </Box>

      {/* Scrollable body */}
      <Box sx={{ flex: 1, overflow: 'auto', px: 3, py: 2.5,
        '&::-webkit-scrollbar': { width: 4 },
        '&::-webkit-scrollbar-thumb': { background: 'rgba(255,255,255,0.1)', borderRadius: 2 },
      }}>

        {/* C3 Assistant Analysis */}
        <Box sx={{ mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1.25 }}>
            <AutoAwesomeIcon sx={{ fontSize: 13, color: '#29B6F6' }} />
            <Typography sx={{ fontSize: 10, fontWeight: 700, color: '#29B6F6', letterSpacing: '0.08em' }}>
              C3 ASSISTANT ANALYSIS
            </Typography>
          </Box>
          <Box sx={{
            background: 'rgba(41,182,246,0.05)',
            border: '1px solid rgba(41,182,246,0.12)',
            borderRadius: '8px',
            px: 2, py: 1.75,
            display: 'flex', flexDirection: 'column', gap: 1.25,
          }}>
            {paragraphs.map((para, i) => (
              <Typography key={i} sx={{
                fontSize: 12, color: 'rgba(255,255,255,0.78)', lineHeight: 1.65,
              }}>
                {para}
              </Typography>
            ))}
          </Box>
        </Box>

        {/* Suggested actions */}
        <Box sx={{ mb: 3 }}>
          <Typography sx={{
            fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.5)',
            letterSpacing: '0.08em', mb: 1.25,
          }}>
            SUGGESTED COLLECTION ACTIONS
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            {gap.suggestedActions.map((action, i) => (
              <Box key={i} sx={{ display: 'flex', gap: 1.25, alignItems: 'flex-start' }}>
                <Box sx={{
                  width: 18, height: 18, borderRadius: '50%', flexShrink: 0, mt: '1px',
                  background: `${PRIORITY_COLOR[gap.priority]}22`,
                  border: `1px solid ${PRIORITY_COLOR[gap.priority]}44`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Typography sx={{ fontSize: 9, fontWeight: 800, color: PRIORITY_COLOR[gap.priority] }}>
                    {i + 1}
                  </Typography>
                </Box>
                <Typography sx={{ fontSize: 12, color: 'rgba(255,255,255,0.72)', lineHeight: 1.55, flex: 1 }}>
                  {action}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>

        {/* Related entities */}
        {(gap.relatedVesselId || gap.relatedNewsId) && (
          <Box sx={{ mb: 3 }}>
            <Typography sx={{
              fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.5)',
              letterSpacing: '0.08em', mb: 1.25,
            }}>
              RELATED INTELLIGENCE
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
              {gap.relatedVesselId && gap.relatedVesselName && (
                <Chip
                  icon={<DirectionsBoatIcon sx={{ fontSize: 12, color: '#29B6F6 !important' }} />}
                  label={gap.relatedVesselName}
                  size="small"
                  onClick={() => onNavigateVessel(gap.relatedVesselId!)}
                  sx={{
                    height: 24, fontSize: 11, cursor: 'pointer',
                    background: 'rgba(41,182,246,0.1)',
                    border: '1px solid rgba(41,182,246,0.3)',
                    color: '#29B6F6',
                    '&:hover': { background: 'rgba(41,182,246,0.18)' },
                  }}
                />
              )}
              {gap.relatedNewsId && gap.relatedNewsTitle && (
                <Chip
                  icon={<ArticleOutlinedIcon sx={{ fontSize: 12, color: '#CE93D8 !important' }} />}
                  label={gap.relatedNewsTitle.length > 48
                    ? gap.relatedNewsTitle.slice(0, 48) + '…'
                    : gap.relatedNewsTitle}
                  size="small"
                  sx={{
                    height: 24, fontSize: 11,
                    background: 'rgba(206,147,216,0.1)',
                    border: '1px solid rgba(206,147,216,0.3)',
                    color: '#CE93D8',
                    maxWidth: 320,
                  }}
                />
              )}
            </Box>
          </Box>
        )}
      </Box>

      {/* Action footer */}
      <Box sx={{
        px: 3, py: 1.75,
        borderTop: '1px solid rgba(255,255,255,0.07)',
        display: 'flex', gap: 1.5, flexShrink: 0,
      }}>
        <Box
          onClick={onAcknowledge}
          sx={{
            flex: 1, py: '8px', borderRadius: '7px', textAlign: 'center',
            cursor: 'pointer',
            background: gap.acknowledged
              ? 'rgba(239,83,80,0.1)'
              : 'rgba(102,187,106,0.12)',
            border: `1px solid ${gap.acknowledged ? 'rgba(239,83,80,0.3)' : 'rgba(102,187,106,0.3)'}`,
            transition: 'background 0.15s',
            '&:hover': {
              background: gap.acknowledged
                ? 'rgba(239,83,80,0.18)'
                : 'rgba(102,187,106,0.2)',
            },
          }}
        >
          <Typography sx={{
            fontSize: 11, fontWeight: 700, letterSpacing: '0.05em',
            color: gap.acknowledged ? '#EF5350' : '#66BB6A',
          }}>
            {gap.acknowledged ? 'Reopen Gap' : 'Mark as Collected'}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}

// ── Empty state ───────────────────────────────────────────────────────────────
function EmptyDetail({ scanning }: { scanning: boolean }) {
  return (
    <Box sx={{
      height: '100%', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', gap: 2, p: 4,
      color: 'rgba(255,255,255,0.25)',
    }}>
      <AutoAwesomeIcon sx={{ fontSize: 38, opacity: 0.3 }} />
      <Typography sx={{ fontSize: 13, textAlign: 'center', lineHeight: 1.6 }}>
        {scanning
          ? 'C3 Assistant is scanning the intelligence corpus for gaps and stale data…'
          : 'Select a gap from the list to view C3 Assistant analysis and suggested collection actions.'}
      </Typography>
    </Box>
  );
}

// ── Filter tab bar ────────────────────────────────────────────────────────────
interface FilterBarProps {
  active: 'all' | GapCategory;
  gaps: InfoGap[];
  onChange: (v: 'all' | GapCategory) => void;
}

function FilterBar({ active, gaps, onChange }: FilterBarProps) {
  const counts: Record<string, number> = useMemo(() => {
    const c: Record<string, number> = { all: gaps.filter(g => !g.acknowledged).length };
    ALL_CATS.forEach(cat => {
      c[cat] = gaps.filter(g => g.category === cat && !g.acknowledged).length;
    });
    return c;
  }, [gaps]);

  const tabs: { key: 'all' | GapCategory; label: string; color: string }[] = [
    { key: 'all',           label: 'All',       color: '#90CAF9' },
    { key: 'vessel_intel',  label: 'Vessel',    color: CATEGORY_COLOR.vessel_intel },
    { key: 'ais_gap',       label: 'AIS',       color: CATEGORY_COLOR.ais_gap },
    { key: 'news_followup', label: 'News',      color: CATEGORY_COLOR.news_followup },
    { key: 'infrastructure',label: 'Infra',     color: CATEGORY_COLOR.infrastructure },
    { key: 'collection_req',label: 'Collection',color: CATEGORY_COLOR.collection_req },
  ];

  return (
    <Box sx={{
      display: 'flex', flexWrap: 'wrap', gap: '4px',
      px: 1.5, py: 1, borderBottom: '1px solid rgba(255,255,255,0.07)',
      flexShrink: 0,
    }}>
      {tabs.map(({ key, label, color }) => {
        const isActive = active === key;
        const cnt = counts[key] ?? 0;
        return (
          <Box
            key={key}
            onClick={() => onChange(key)}
            sx={{
              display: 'inline-flex', alignItems: 'center', gap: '4px',
              px: '8px', height: 24, borderRadius: '6px',
              cursor: 'pointer',
              background: isActive ? `${color}22` : 'transparent',
              border: `1px solid ${isActive ? `${color}55` : 'rgba(255,255,255,0.07)'}`,
              transition: 'all 0.15s',
              '&:hover': { background: `${color}14`, borderColor: `${color}40` },
            }}
          >
            <Typography sx={{
              fontSize: 10.5, fontWeight: isActive ? 600 : 400,
              color: isActive ? color : 'rgba(255,255,255,0.5)',
            }}>
              {label}
            </Typography>
            {cnt > 0 && (
              <Box sx={{
                minWidth: 14, height: 14, borderRadius: '4px', px: '3px',
                background: isActive ? `${color}33` : 'rgba(255,255,255,0.08)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Typography sx={{ fontSize: 9, fontWeight: 700, color: isActive ? color : 'rgba(255,255,255,0.4)' }}>
                  {cnt}
                </Typography>
              </Box>
            )}
          </Box>
        );
      })}
    </Box>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function InformationGap() {
  const { state, dispatch } = useApp();

  const [gaps, setGaps]           = useState<InfoGap[]>(() => buildGaps());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter]       = useState<'all' | GapCategory>('all');
  const [scanning, setScanning]   = useState(true);
  const [lastScan, setLastScan]   = useState<Date | null>(null);

  // Initial scan animation on mount
  useEffect(() => {
    const t = setTimeout(() => {
      setScanning(false);
      setLastScan(new Date());
    }, 1800);
    return () => clearTimeout(t);
  }, []);

  const handleRescan = useCallback(() => {
    setScanning(true);
    setSelectedId(null);
    setTimeout(() => {
      setGaps(buildGaps());
      setScanning(false);
      setLastScan(new Date());
    }, 1800);
  }, []);

  const handleAcknowledge = useCallback((id: string) => {
    setGaps(prev => prev.map(g => g.id === id ? { ...g, acknowledged: !g.acknowledged } : g));
  }, []);

  const handleNavigateVessel = useCallback((vesselId: string) => {
    dispatch({ type: 'SET_SELECTED_VESSEL', payload: vesselId });
    // Navigate to VOI tracker — simplest: open a link. We use navigate via window.location for simplicity,
    // but since we're already in the router, we'll just set selected vessel; user can go to VOI tab.
  }, [dispatch]);

  const filtered = useMemo(() =>
    gaps.filter(g => filter === 'all' || g.category === filter),
    [gaps, filter],
  );

  const selectedGap = useMemo(() =>
    gaps.find(g => g.id === selectedId) ?? null,
    [gaps, selectedId],
  );

  const criticalCount = useMemo(() => gaps.filter(g => g.priority === 'critical' && !g.acknowledged).length, [gaps]);
  const highCount     = useMemo(() => gaps.filter(g => g.priority === 'high'     && !g.acknowledged).length, [gaps]);
  const mediumCount   = useMemo(() => gaps.filter(g => g.priority === 'medium'   && !g.acknowledged).length, [gaps]);
  const lowCount      = useMemo(() => gaps.filter(g => g.priority === 'low'      && !g.acknowledged).length, [gaps]);

  // Auto-select first gap after scan completes
  useEffect(() => {
    if (!scanning && !selectedId && filtered.length > 0) {
      setSelectedId(filtered[0].id);
    }
  }, [scanning]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep a stable reference to the selected vessel for sidebar
  const selectedVessel = useMemo(() =>
    state.vessels.find(v => v.id === selectedGap?.relatedVesselId) ?? null,
    [state.vessels, selectedGap],
  );
  void selectedVessel;

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Page header — merged with C3 Assistant agent status */}
      <Box sx={{
        px: 3, pt: 2, pb: 0,
        borderBottom: '1px solid rgba(255,255,255,0.07)',
        flexShrink: 0,
      }}>
        {/* Title + status row */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pb: 1.5 }}>
          <Box sx={{
            width: 34, height: 34, borderRadius: '9px', flexShrink: 0,
            background: 'linear-gradient(135deg, rgba(41,182,246,0.25), rgba(0,151,167,0.25))',
            border: '1px solid rgba(41,182,246,0.35)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <AutoAwesomeIcon sx={{ fontSize: 17, color: '#29B6F6' }} />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1rem', lineHeight: 1.2 }}>
                Information Gap Analysis
              </Typography>
              {scanning ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Box sx={{
                    width: 6, height: 6, borderRadius: '50%', background: '#FFA726',
                    animation: 'gap-pulse 1s ease-in-out infinite',
                    '@keyframes gap-pulse': {
                      '0%,100%': { opacity: 1, transform: 'scale(1)' },
                      '50%': { opacity: 0.4, transform: 'scale(0.7)' },
                    },
                  }} />
                  <Typography sx={{ fontSize: 9, color: '#FFA726', fontWeight: 600, letterSpacing: '0.08em' }}>
                    SCANNING
                  </Typography>
                </Box>
              ) : (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Box sx={{ width: 6, height: 6, borderRadius: '50%', background: '#66BB6A' }} />
                  <Typography sx={{ fontSize: 9, color: '#66BB6A', fontWeight: 600, letterSpacing: '0.08em' }}>
                    ACTIVE
                  </Typography>
                </Box>
              )}
            </Box>
            <Typography sx={{ fontSize: 10, color: 'rgba(255,255,255,0.38)', mt: '1px' }}>
              {scanning
                ? 'Analysing intelligence corpus…'
                : lastScan
                  ? `Last scan ${formatDistanceToNow(lastScan, { addSuffix: true })} · ${gaps.length} gaps identified`
                  : `${gaps.length} gaps identified`}
            </Typography>
          </Box>
          <Tooltip title="Re-scan now">
            <span>
              <IconButton
                size="small"
                onClick={handleRescan}
                disabled={scanning}
                sx={{ color: 'rgba(255,255,255,0.4)', '&:hover': { color: '#29B6F6' } }}
              >
                <RefreshIcon sx={{ fontSize: 16,
                  animation: scanning ? 'gap-spin 1s linear infinite' : 'none',
                  '@keyframes gap-spin': { from: { transform: 'rotate(0deg)' }, to: { transform: 'rotate(360deg)' } },
                }} />
              </IconButton>
            </span>
          </Tooltip>
        </Box>

        {/* Scan progress bar */}
        {scanning && (
          <LinearProgress
            variant="indeterminate"
            sx={{
              height: 2, mx: -3,
              background: 'rgba(41,182,246,0.1)',
              '& .MuiLinearProgress-bar': { background: 'linear-gradient(90deg,#29B6F6,#CE93D8)' },
            }}
          />
        )}

        {/* Priority stats strip */}
        {!scanning && (
          <Box sx={{ display: 'flex', pb: 1.5, pt: 0.5 }}>
            {[
              { label: 'CRITICAL', count: criticalCount, color: '#EF5350' },
              { label: 'HIGH',     count: highCount,     color: '#FF8F00' },
              { label: 'MEDIUM',   count: mediumCount,   color: '#FFA726' },
              { label: 'LOW',      count: lowCount,      color: '#78909C' },
            ].map(({ label, count, color }) => (
              <Box key={label} sx={{ display: 'flex', alignItems: 'center', gap: '5px', mr: 2 }}>
                <Box sx={{
                  width: 16, height: 16, borderRadius: '4px',
                  background: `${color}22`, border: `1px solid ${color}55`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  <Typography sx={{ fontSize: 9, fontWeight: 800, color, lineHeight: 1 }}>{count}</Typography>
                </Box>
                <Typography sx={{ fontSize: 9, color: 'rgba(255,255,255,0.4)', letterSpacing: '0.05em' }}>
                  {label}
                </Typography>
              </Box>
            ))}
          </Box>
        )}
      </Box>

      {/* Main split layout */}
      <Box sx={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>

        {/* Left: gap list */}
        <Box sx={{
          width: 320, flexShrink: 0, display: 'flex', flexDirection: 'column',
          borderRight: '1px solid rgba(255,255,255,0.07)', overflow: 'hidden',
        }}>
          <FilterBar active={filter} gaps={gaps} onChange={setFilter} />

          <Box sx={{
            flex: 1, overflow: 'auto',
            '&::-webkit-scrollbar': { width: 4 },
            '&::-webkit-scrollbar-thumb': { background: 'rgba(255,255,255,0.1)', borderRadius: 2 },
          }}>
            {scanning
              ? Array.from({ length: 5 }).map((_, i) => (
                  <Box key={i} sx={{ px: 1.5, py: 1.5, borderBottom: '1px solid rgba(255,255,255,0.05)', opacity: 0.4 }}>
                    <Box sx={{ height: 10, width: '60%', borderRadius: 1, background: 'rgba(255,255,255,0.1)', mb: 1 }} />
                    <Box sx={{ height: 8, width: '85%', borderRadius: 1, background: 'rgba(255,255,255,0.07)', mb: 0.5 }} />
                    <Box sx={{ height: 8, width: '70%', borderRadius: 1, background: 'rgba(255,255,255,0.05)' }} />
                  </Box>
                ))
              : filtered.length === 0
                ? (
                  <Box sx={{ p: 3, textAlign: 'center' }}>
                    <Typography sx={{ fontSize: 12, color: 'rgba(255,255,255,0.3)' }}>
                      No gaps in this category.
                    </Typography>
                  </Box>
                )
                : filtered.map(gap => (
                  <GapCard
                    key={gap.id}
                    gap={gap}
                    selected={gap.id === selectedId}
                    onSelect={() => setSelectedId(gap.id)}
                    onAcknowledge={e => { e.stopPropagation(); handleAcknowledge(gap.id); }}
                  />
                ))}
          </Box>

          {/* List footer summary */}
          {!scanning && (
            <Box sx={{
              px: 1.5, py: 1, borderTop: '1px solid rgba(255,255,255,0.07)',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              flexShrink: 0,
            }}>
              <Typography sx={{ fontSize: 9.5, color: 'rgba(255,255,255,0.3)' }}>
                {filtered.filter(g => !g.acknowledged).length} open ·{' '}
                {filtered.filter(g => g.acknowledged).length} collected
              </Typography>
              <Typography sx={{ fontSize: 9.5, color: 'rgba(255,255,255,0.2)' }}>
                {filtered.length} total
              </Typography>
            </Box>
          )}
        </Box>

        {/* Right: detail panel */}
        <Box sx={{ flex: 1, overflow: 'hidden', minWidth: 0 }}>
          {selectedGap && !scanning
            ? <GapDetail
                gap={selectedGap}
                onAcknowledge={() => handleAcknowledge(selectedGap.id)}
                onNavigateVessel={handleNavigateVessel}
              />
            : <EmptyDetail scanning={scanning} />}
        </Box>
      </Box>
    </Box>
  );
}
