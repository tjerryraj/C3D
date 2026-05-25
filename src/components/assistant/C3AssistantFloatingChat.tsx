import { useState, useRef, useEffect, useMemo } from 'react';
import {
  Box, Paper, Typography, IconButton, TextField, InputAdornment,
  Avatar, Chip, Button, Tooltip, Badge, Card, CardContent, CardActions, Collapse,
} from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import PersonIcon from '@mui/icons-material/Person';
import SendIcon from '@mui/icons-material/Send';
import CloseIcon from '@mui/icons-material/Close';
import OpenInFullIcon from '@mui/icons-material/OpenInFull';
import CloseFullscreenIcon from '@mui/icons-material/CloseFullscreen';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import EditIcon from '@mui/icons-material/Edit';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import DownloadIcon from '@mui/icons-material/Download';
import DirectionsBoatIcon from '@mui/icons-material/DirectionsBoat';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import { format } from 'date-fns';
import { useApp } from '../../context/AppContext';
import { useC3Stream } from '../../hooks/useC3Stream';
import type { C3Message, RuleRecommendation, AnomalyRule, ThreatScenario, ThreatLevel, Vessel } from '../../types';
import { backgroundVessels } from '../../data/backgroundVessels';
import type { BgVessel } from '../../data/backgroundVessels';
import { flagImgUrl } from '../../utils/flagUtils';

const THREAT_COLOR: Record<ThreatLevel, string> = {
  none: '#78909C', low: '#66BB6A', medium: '#FFA726', high: '#EF5350', critical: '#B71C1C',
};

const FINDVESSEL_PREFIX     = '/findvessel ';
const FINDVESSELFLAG_PREFIX = '/findvesselflag ';

// ── Flag suggestion type ──────────────────────────────────────────────────────
interface FlagSuggestion { country: string; count: number; }

// Pre-count background vessel flags at module level (runs once)
const bgFlagCounts: Map<string, number> = new Map();
backgroundVessels.forEach(v => {
  if (v.flag) bgFlagCounts.set(v.flag, (bgFlagCounts.get(v.flag) ?? 0) + 1);
});

// ── Unified suggestion type ───────────────────────────────────────────────────
type VesselSuggestion =
  | { kind: 'tracked'; vessel: Vessel }
  | { kind: 'background'; vessel: BgVessel };

// Deduplicate background vessels by name (pools repeat names via modulo pick)
// computed once at module level — not recalculated on every render
const bgVesselIndex: Map<string, BgVessel> = new Map();
backgroundVessels.forEach(v => { if (!bgVesselIndex.has(v.name)) bgVesselIndex.set(v.name, v); });

// ── Recommendation card (mini) ────────────────────────────────────────────────
function MiniRecommendationCard({ recommendation, messageId }: { recommendation: RuleRecommendation; messageId: string }) {
  const { dispatch, acceptRecommendation, rejectRecommendation } = useApp();
  const [accepted, setAccepted] = useState(recommendation.status === 'accepted');
  const [rejected, setRejected] = useState(recommendation.status === 'rejected');

  const handleAccept = () => {
    setAccepted(true);
    acceptRecommendation(messageId, recommendation);
    if (recommendation.type === 'new_rule') {
      const d = recommendation.details as Partial<AnomalyRule>;
      dispatch({
        type: 'ADD_ANOMALY_RULE',
        payload: {
          id: d.id ?? `rule_c3_${Date.now()}`,
          name: d.name ?? recommendation.title,
          description: d.description ?? recommendation.rationale,
          category: d.category ?? 'operational',
          weight: d.weight ?? 75,
          enabled: true,
          triggeredVessels: [],
          lastTriggered: null,
          totalTriggers: 0,
          isNew: true,
          recommendedBy: 'c3',
        },
      });
    }
    if (recommendation.type === 'new_scenario') {
      const d = recommendation.details as Partial<ThreatScenario>;
      dispatch({
        type: 'ADD_THREAT_SCENARIO',
        payload: {
          id: d.id ?? `scenario_c3_${Date.now()}`,
          name: d.name ?? recommendation.title,
          description: d.description ?? recommendation.rationale,
          icon: (d as { icon?: string }).icon ?? '🔍',
          color: (d as { color?: string }).color ?? '#7B1FA2',
          ruleWeights: (d as { ruleWeights?: Record<string, number> }).ruleWeights ?? {},
          thresholds: (d as { thresholds?: { low: number; medium: number; high: number; critical: number } }).thresholds ?? { low: 30, medium: 55, high: 80, critical: 110 },
          enabled: true,
          isNew: true,
          recommendedBy: 'c3',
          lastModified: new Date().toISOString(),
        },
      });
    }
  };

  if (accepted) return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.75, px: 1, py: 0.5, borderRadius: 1, background: 'rgba(102,187,106,0.1)', border: '1px solid rgba(102,187,106,0.3)' }}>
      <CheckCircleIcon sx={{ fontSize: 13, color: '#66BB6A' }} />
      <Typography variant="caption" sx={{ color: '#66BB6A', fontSize: '0.68rem' }}>Accepted</Typography>
    </Box>
  );
  if (rejected) return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.75, px: 1, py: 0.5, borderRadius: 1, background: 'rgba(239,83,80,0.1)', border: '1px solid rgba(239,83,80,0.3)' }}>
      <CancelIcon sx={{ fontSize: 13, color: '#EF5350' }} />
      <Typography variant="caption" sx={{ color: '#EF5350', fontSize: '0.68rem' }}>Rejected</Typography>
    </Box>
  );

  return (
    <Card sx={{ mt: 0.75, border: '1px solid rgba(41,182,246,0.3)', background: 'rgba(41,182,246,0.05)' }}>
      <CardContent sx={{ p: 1, '&:last-child': { pb: 1 } }}>
        <Chip label={recommendation.type === 'new_rule' ? 'NEW RULE' : recommendation.type === 'new_scenario' ? 'NEW SCENARIO' : 'MODIFY'}
          size="small" color="primary" sx={{ fontSize: '0.6rem', fontWeight: 700, height: 16, mb: 0.5 }} />
        <Typography variant="caption" fontWeight={700} display="block" noWrap>{recommendation.title}</Typography>
        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem', lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {recommendation.rationale}
        </Typography>
      </CardContent>
      <CardActions sx={{ px: 1, pb: 1, pt: 0, gap: 0.5 }}>
        <Button startIcon={<CheckCircleIcon sx={{ fontSize: 12 }} />} variant="contained" color="success" size="small"
          onClick={handleAccept} sx={{ fontSize: '0.65rem', py: 0.25, px: 0.75, minWidth: 0 }}>Accept</Button>
        <Button startIcon={<CancelIcon sx={{ fontSize: 12 }} />} variant="outlined" color="error" size="small"
          onClick={() => { setRejected(true); rejectRecommendation(messageId); }}
          sx={{ fontSize: '0.65rem', py: 0.25, px: 0.75, minWidth: 0 }}>Reject</Button>
        <Button startIcon={<EditIcon sx={{ fontSize: 12 }} />} variant="outlined" size="small"
          sx={{ fontSize: '0.65rem', py: 0.25, px: 0.75, minWidth: 0 }}>Edit</Button>
      </CardActions>
    </Card>
  );
}

// ── Streaming bubble (shown while waiting for LLM response) ──────────────────
function StreamingBubble({ content }: { content: string }) {
  const renderContent = (text: string) => text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part
  );
  return (
    <Box sx={{ display: 'flex', flexDirection: 'row', gap: 1, mb: 1.5 }}>
      <Avatar sx={{ width: 26, height: 26, background: 'linear-gradient(135deg, #29B6F6cc, #29B6F688)', flexShrink: 0, mt: 0.25 }}>
        <AutoAwesomeIcon sx={{ fontSize: 13 }} />
      </Avatar>
      <Box sx={{ flex: 1, maxWidth: '88%' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.35 }}>
          <Typography variant="caption" fontWeight={700} sx={{ color: '#29B6F6', fontSize: '0.68rem' }}>
            C3 Assistant
          </Typography>
          <Box sx={{ display: 'flex', gap: '3px', alignItems: 'center' }}>
            {[0, 1, 2].map(i => (
              <Box key={i} sx={{
                width: 4, height: 4, borderRadius: '50%', background: '#29B6F6',
                animation: 'c3pulse 1.2s ease-in-out infinite',
                animationDelay: `${i * 0.2}s`,
                '@keyframes c3pulse': {
                  '0%, 100%': { opacity: 0.3, transform: 'scale(0.8)' },
                  '50%': { opacity: 1, transform: 'scale(1.2)' },
                },
              }} />
            ))}
          </Box>
        </Box>
        <Paper sx={{
          p: 1,
          background: theme => theme.palette.mode === 'dark' ? 'rgba(13,43,69,0.85)' : 'rgba(41,182,246,0.07)',
          border: theme => theme.palette.mode === 'dark' ? '1px solid rgba(41,182,246,0.18)' : '1px solid rgba(41,182,246,0.25)',
          borderLeft: '3px solid #29B6F6',
          borderRadius: '3px 8px 8px 8px',
        }}>
          <Typography variant="caption" sx={{ lineHeight: 1.6, fontSize: '0.78rem', whiteSpace: 'pre-wrap' }}>
            {content
              ? content.split('\n').map((line, i, arr) => (
                  <span key={i}>{renderContent(line)}{i < arr.length - 1 && <br />}</span>
                ))
              : <span style={{ opacity: 0.4 }}>Thinking…</span>}
          </Typography>
        </Paper>
      </Box>
    </Box>
  );
}

// ── Message variant styling ───────────────────────────────────────────────────
type MsgVariant = 'normal' | 'investigation' | 'news' | 'recommendation' | 'report';

function getMsgVariant(msg: C3Message): MsgVariant {
  if (msg.report)                              return 'report';
  if (msg.recommendation)                      return 'recommendation';
  if (msg.triggerType === 'anomaly_cluster')   return 'investigation';
  if (msg.triggerType === 'news')              return 'news';
  return 'normal';
}

const VARIANT: Record<MsgVariant, {
  accent: string;
  darkBg: string;  lightBg: string;
  darkBorder: string; lightBorder: string;
  label: string | null; labelIcon: string;
}> = {
  normal: {
    accent: '#29B6F6',
    darkBg: 'rgba(13,43,69,0.85)',        lightBg: 'rgba(41,182,246,0.07)',
    darkBorder: 'rgba(41,182,246,0.18)',   lightBorder: 'rgba(41,182,246,0.25)',
    label: null, labelIcon: '',
  },
  investigation: {
    accent: '#FFA726',
    darkBg: 'rgba(80,40,0,0.55)',          lightBg: 'rgba(255,167,38,0.07)',
    darkBorder: 'rgba(255,167,38,0.35)',   lightBorder: 'rgba(255,167,38,0.28)',
    label: 'ALERT INVESTIGATION', labelIcon: '⚠',
  },
  news: {
    accent: '#AB47BC',
    darkBg: 'rgba(49,18,60,0.65)',         lightBg: 'rgba(171,71,188,0.07)',
    darkBorder: 'rgba(171,71,188,0.35)',   lightBorder: 'rgba(171,71,188,0.28)',
    label: 'NEWS BRIEFING', labelIcon: '📰',
  },
  recommendation: {
    accent: '#42A5F5',
    darkBg: 'rgba(10,36,80,0.75)',         lightBg: 'rgba(21,101,192,0.08)',
    darkBorder: 'rgba(66,165,245,0.38)',   lightBorder: 'rgba(21,101,192,0.28)',
    label: 'RECOMMENDATION', labelIcon: '📋',
  },
  report: {
    accent: '#EF5350',
    darkBg: 'rgba(60,10,10,0.65)',         lightBg: 'rgba(183,28,28,0.06)',
    darkBorder: 'rgba(239,83,80,0.35)',    lightBorder: 'rgba(183,28,28,0.25)',
    label: 'BOARDING REPORT', labelIcon: '📄',
  },
};

// ── Message bubble ────────────────────────────────────────────────────────────
function MiniMessage({ msg, highlighted = false }: { msg: C3Message; highlighted?: boolean }) {
  const isAssistant = msg.role === 'assistant';
  const variant = isAssistant ? getMsgVariant(msg) : 'normal';
  const v = VARIANT[variant];

  const renderContent = (text: string) => text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part
  );

  return (
    <Box
      data-msg-id={msg.id}
      sx={{
        display: 'flex', flexDirection: isAssistant ? 'row' : 'row-reverse', gap: 1, mb: 1.5,
        borderRadius: 1.5,
        transition: 'background 0.4s ease',
        background: highlighted ? 'rgba(41,182,246,0.12)' : 'transparent',
        outline: highlighted ? '1px solid rgba(41,182,246,0.35)' : '1px solid transparent',
        mx: -0.75, px: 0.75,
      }}
    >
      <Avatar sx={{
        width: 26, height: 26, flexShrink: 0, mt: 0.25,
        background: isAssistant
          ? `linear-gradient(135deg, ${v.accent}cc, ${v.accent}88)`
          : theme => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(21,101,192,0.15)',
      }}>
        {isAssistant ? <AutoAwesomeIcon sx={{ fontSize: 13 }} /> : <PersonIcon sx={{ fontSize: 13 }} />}
      </Avatar>
      <Box sx={{ flex: 1, maxWidth: '88%' }}>
        {/* Sender row */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.35, flexDirection: isAssistant ? 'row' : 'row-reverse' }}>
          <Typography variant="caption" fontWeight={700} sx={{ color: isAssistant ? v.accent : 'text.secondary', fontSize: '0.68rem' }}>
            {isAssistant ? 'C3 Assistant' : 'You'}
          </Typography>
          {/* Variant badge — only for non-normal assistant messages */}
          {isAssistant && v.label && (
            <Chip
              label={`${v.labelIcon} ${v.label}`}
              size="small"
              sx={{
                fontSize: '0.55rem', fontWeight: 700, height: 15, letterSpacing: '0.04em',
                color: v.accent,
                background: `${v.accent}18`,
                border: `1px solid ${v.accent}44`,
              }}
            />
          )}
          <Typography variant="caption" sx={{ color: 'text.disabled', fontSize: '0.62rem', ml: 'auto' }}>
            {format(new Date(msg.timestamp), 'HH:mm')}
          </Typography>
        </Box>
        {/* Bubble */}
        <Paper sx={{
          p: 1,
          background: isAssistant
            ? theme => theme.palette.mode === 'dark' ? v.darkBg : v.lightBg
            : theme => theme.palette.mode === 'dark' ? 'rgba(21,101,192,0.2)' : 'rgba(21,101,192,0.12)',
          border: isAssistant
            ? theme => theme.palette.mode === 'dark' ? `1px solid ${v.darkBorder}` : `1px solid ${v.lightBorder}`
            : theme => theme.palette.mode === 'dark' ? '1px solid rgba(21,101,192,0.3)' : '1px solid rgba(21,101,192,0.25)',
          borderLeft: isAssistant ? `3px solid ${v.accent}` : undefined,
          borderRadius: isAssistant ? '3px 8px 8px 8px' : '8px 3px 8px 8px',
        }}>
          <Typography variant="caption" sx={{ lineHeight: 1.6, fontSize: '0.78rem', whiteSpace: 'pre-wrap' }}>
            {msg.content.split('\n').map((line, i, arr) => (
              <span key={i}>{renderContent(line)}{i < arr.length - 1 && <br />}</span>
            ))}
          </Typography>
        </Paper>
        {msg.recommendation && msg.recommendation.status === 'pending' && (
          <MiniRecommendationCard recommendation={msg.recommendation} messageId={msg.id} />
        )}
        {msg.report && (
          <Box
            component="a"
            href={msg.report.blobUrl}
            download={msg.report.fileName}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              mt: 0.75,
              px: 1.25,
              py: 0.75,
              borderRadius: 1.5,
              border: '1px solid rgba(183,28,28,0.35)',
              background: theme =>
                theme.palette.mode === 'dark'
                  ? 'rgba(183,28,28,0.12)'
                  : 'rgba(183,28,28,0.06)',
              textDecoration: 'none',
              cursor: 'pointer',
              transition: 'background 0.15s',
              '&:hover': {
                background: theme =>
                  theme.palette.mode === 'dark'
                    ? 'rgba(183,28,28,0.22)'
                    : 'rgba(183,28,28,0.12)',
              },
            }}
          >
            <PictureAsPdfIcon sx={{ fontSize: 20, color: '#E53935', flexShrink: 0 }} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="caption" fontWeight={700} display="block" noWrap
                sx={{ color: '#E53935', fontSize: '0.72rem' }}>
                {msg.report.fileName}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.64rem' }}>
                Boarding Operations Report · PDF · Click to download
              </Typography>
            </Box>
            <DownloadIcon sx={{ fontSize: 16, color: 'text.secondary', flexShrink: 0 }} />
          </Box>
        )}
      </Box>
    </Box>
  );
}

// ── Panel dimensions ──────────────────────────────────────────────────────────
const COMPACT  = { width: 360, height: 500 } as const;
const EXPANDED = { width: 620, height: 720 } as const;

// ── Main floating chat ────────────────────────────────────────────────────────
export default function C3FloatingChat() {
  const { state, dispatch, sendC3Message, commitC3Response, navigateToVessel } = useApp();
  const { streamingState, isLoading, sendWithStream } = useC3Stream();

  const [open, setOpen]           = useState(false);
  const [expanded, setExpanded]   = useState(false);
  const [input, setInput]         = useState('');
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);
  const [suggestionIdx, setSuggestionIdx]         = useState(-1);
  const [flagSuggestionIdx, setFlagSuggestionIdx] = useState(-1);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Track how many messages were seen the last time the panel was open
  const [lastSeenCount, setLastSeenCount] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // ── /findvesselflag autocomplete ───────────────────────────────────────────
  // Must be checked BEFORE /findvessel to avoid prefix clash
  const findVesselFlagQuery = input.toLowerCase().startsWith(FINDVESSELFLAG_PREFIX.toLowerCase())
    ? input.slice(FINDVESSELFLAG_PREFIX.length)
    : null;

  const flagSuggestions: FlagSuggestion[] = (() => {
    if (findVesselFlagQuery === null) return [];
    const q = findVesselFlagQuery.toLowerCase();
    // Merge tracked vessel flag counts with pre-computed bg counts
    const counts = new Map<string, number>(bgFlagCounts);
    state.vessels.forEach(v => {
      if (v.flag) counts.set(v.flag, (counts.get(v.flag) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .filter(([flag]) => q === '' || flag.toLowerCase().includes(q))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([country, count]) => ({ country, count }));
  })();

  // Reset keyboard selection when flag query changes
  useEffect(() => { setFlagSuggestionIdx(-1); }, [findVesselFlagQuery]);

  // ── /findvessel autocomplete ────────────────────────────────────────────────
  // Only active when NOT in /findvesselflag mode
  const findVesselQuery = findVesselFlagQuery === null && input.toLowerCase().startsWith(FINDVESSEL_PREFIX.toLowerCase())
    ? input.slice(FINDVESSEL_PREFIX.length)
    : null;

  const suggestions: VesselSuggestion[] = (() => {
    if (findVesselQuery === null) return [];
    const q = findVesselQuery.toLowerCase();
    const trackedNames = new Set(state.vessels.map(v => v.name));

    // Tracked vessels (full detail panel available) — shown first
    const tracked: VesselSuggestion[] = state.vessels
      .filter(v => q === '' || v.name.toLowerCase().includes(q))
      .map(v => ({ kind: 'tracked', vessel: v }));

    // Background vessels (fly-to only; exclude names already in tracked list)
    const bg: VesselSuggestion[] = [];
    bgVesselIndex.forEach(v => {
      if (trackedNames.has(v.name)) return;
      if (q === '' || v.name.toLowerCase().includes(q)) {
        bg.push({ kind: 'background', vessel: v });
      }
    });

    return [...tracked, ...bg].slice(0, 10);
  })();

  // Reset keyboard selection when query changes
  useEffect(() => {
    setSuggestionIdx(-1);
  }, [findVesselQuery]);

  // Unread = messages received while the panel was closed
  const unreadCount = Math.max(0, state.c3Messages.length - lastSeenCount);

  // When the panel opens: mark all current messages as read
  useEffect(() => {
    if (open) {
      setLastSeenCount(state.c3Messages.length);
    }
  }, [open, state.c3Messages.length]);

  // Scroll to bottom when new messages arrive or streaming content grows (while open)
  useEffect(() => {
    if (open && messagesEndRef.current && !state.focusC3MessageId) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [state.c3Messages, streamingState, open, state.focusC3MessageId]);

  // React to focusC3MessageId — open panel, scroll to message, highlight it
  useEffect(() => {
    if (!state.focusC3MessageId) return;
    const targetId = state.focusC3MessageId;
    setOpen(true);
    setHighlightedMsgId(targetId);
    // Clear the state-level focus signal immediately so it doesn't re-fire
    dispatch({ type: 'SET_FOCUS_C3_MESSAGE', payload: null });
    // Scroll after the panel has had time to open and render
    setTimeout(() => {
      const el = document.querySelector(`[data-msg-id="${targetId}"]`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 350);
    // Remove highlight after animation completes
    setTimeout(() => setHighlightedMsgId(null), 2800);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.focusC3MessageId]);

  // Tour: auto-open the chat panel for steps that need it (2=chat panel, 3=messages, 4=input)
  useEffect(() => {
    if (state.tourActive && [2, 3, 4].includes(state.tourStep)) {
      setOpen(true);
    }
  }, [state.tourActive, state.tourStep]);

  const executeFindVesselFlag = (s: FlagSuggestion) => {
    dispatch({ type: 'ADD_FLAG_FILTER', payload: s.country });
    setInput('');
    setFlagSuggestionIdx(-1);
  };

  const executeFindVessel = (s: VesselSuggestion) => {
    if (s.kind === 'tracked') {
      // Opens tracked vessel detail panel + flies to vessel
      navigateToVessel(s.vessel.id);
    } else {
      // Background vessel — fly to position and open bg vessel detail panel
      dispatch({ type: 'SET_MAP_FLY_TO', payload: { lat: s.vessel.lat, lon: s.vessel.lon, zoom: 9 } });
      dispatch({ type: 'SET_SELECTED_BG_VESSEL', payload: s.vessel.mmsi });
    }
    setInput('');
    setSuggestionIdx(-1);
  };

  // Snapshot of chat history passed to the LLM (excludes the current in-flight message)
  const conversationHistory = useMemo(() => state.c3Messages, [state.c3Messages]);

  const handleSend = () => {
    const text = input.trim();
    if (!text || isLoading) return;

    // Handle /findvesselflag command — must be checked before /findvessel
    if (text.toLowerCase().startsWith(FINDVESSELFLAG_PREFIX.toLowerCase())) {
      const query = text.slice(FINDVESSELFLAG_PREFIX.length).trim().toLowerCase();
      const match = flagSuggestionIdx >= 0
        ? flagSuggestions[flagSuggestionIdx]
        : flagSuggestions.find(s => s.country.toLowerCase() === query)
          ?? flagSuggestions.find(s => s.country.toLowerCase().includes(query));
      if (match) executeFindVesselFlag(match);
      else setInput('');
      return;
    }

    // Handle /findvessel command — don't send to chat
    if (text.toLowerCase().startsWith(FINDVESSEL_PREFIX.toLowerCase())) {
      const query = text.slice(FINDVESSEL_PREFIX.length).trim().toLowerCase();
      // Keyboard-selected suggestion takes priority, otherwise best name match
      const match = suggestionIdx >= 0
        ? suggestions[suggestionIdx]
        : suggestions.find(s => s.vessel.name.toLowerCase() === query)
          ?? suggestions.find(s => s.vessel.name.toLowerCase().includes(query));
      if (match) executeFindVessel(match);
      else setInput('');
      return;
    }

    setInput('');
    // Dispatch user message to state immediately
    sendC3Message(text);
    // Stream Claude response — onCommit fires when the stream completes
    sendWithStream(text, state, conversationHistory, (parsed, msgId) => {
      commitC3Response(msgId, parsed.displayContent, parsed.recommendation);
    });
  };

  const dim = expanded ? EXPANDED : COMPACT;

  return (
    <>
      {/* Outer fixed wrapper — holds both the autocomplete dropdown and the chat panel */}
      <Box data-tour-id="c3-chat-outer" sx={{ position: 'fixed', bottom: 80, right: 20, zIndex: 1400 }}>

        {/* /findvesselflag autocomplete dropdown */}
        {open && flagSuggestions.length > 0 && (
          <Paper
            elevation={10}
            sx={{
              position: 'absolute',
              bottom: 'calc(100% + 6px)',
              left: 0,
              width: dim.width,
              zIndex: 1410,
              background: theme => theme.palette.mode === 'dark' ? '#0D2235' : '#fff',
              border: '1px solid rgba(102,187,106,0.35)',
              borderRadius: 1.5,
              overflow: 'hidden',
              maxHeight: 320,
              overflowY: 'auto',
            }}
          >
            {/* Dropdown header */}
            <Box sx={{
              px: 1.5, py: 0.75,
              borderBottom: '1px solid rgba(102,187,106,0.12)',
              display: 'flex', alignItems: 'center', gap: 1,
              background: theme => theme.palette.mode === 'dark'
                ? 'rgba(13,34,53,0.9)' : 'rgba(102,187,106,0.05)',
            }}>
              <Typography sx={{ fontSize: 13 }}>🏳️</Typography>
              <Typography variant="caption" sx={{ color: '#66BB6A', fontWeight: 700, fontSize: '0.67rem', letterSpacing: '0.07em' }}>
                /findvesselflag — {flagSuggestions.length} flag{flagSuggestions.length !== 1 ? 's' : ''} · ↑↓ navigate · Enter to filter
              </Typography>
            </Box>

            {/* Flag rows */}
            {flagSuggestions.map((s, idx) => {
              const url = flagImgUrl(s.country);
              const alreadyActive = state.vesselFilters.flags.includes(s.country);
              return (
                <Box
                  key={s.country}
                  onClick={() => executeFindVesselFlag(s)}
                  sx={{
                    px: 1.5, py: 0.85,
                    display: 'flex', alignItems: 'center', gap: 1.25,
                    cursor: 'pointer',
                    background: idx === flagSuggestionIdx
                      ? 'rgba(102,187,106,0.12)'
                      : 'transparent',
                    borderBottom: '1px solid',
                    borderColor: theme => theme.palette.mode === 'dark'
                      ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)',
                    transition: 'background 0.1s',
                    '&:hover': { background: 'rgba(102,187,106,0.08)' },
                    '&:last-child': { borderBottom: 'none' },
                  }}
                >
                  {/* Flag image */}
                  {url
                    ? <Box component="img" src={url} alt={s.country}
                        sx={{ width: 24, height: 'auto', borderRadius: '2px', flexShrink: 0,
                              boxShadow: '0 1px 3px rgba(0,0,0,0.3)' }} />
                    : <Box sx={{ width: 24, height: 16, borderRadius: '2px', flexShrink: 0,
                                 background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)',
                                 display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Typography sx={{ fontSize: 10 }}>🏳️</Typography>
                      </Box>
                  }
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="caption" fontWeight={700} display="block" noWrap sx={{ fontSize: '0.76rem' }}>
                      {s.country}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.64rem' }}>
                      {s.count} vessel{s.count !== 1 ? 's' : ''} on map
                    </Typography>
                  </Box>
                  {alreadyActive ? (
                    <Chip label="ACTIVE" size="small"
                      sx={{ fontSize: '0.55rem', height: 14, fontWeight: 700, flexShrink: 0,
                            color: '#66BB6A', background: 'rgba(102,187,106,0.18)',
                            border: '1px solid rgba(102,187,106,0.35)' }} />
                  ) : (
                    <Chip label="FILTER" size="small"
                      sx={{ fontSize: '0.55rem', height: 14, fontWeight: 700, flexShrink: 0,
                            color: '#78909C', background: 'rgba(120,144,156,0.12)',
                            border: '1px solid rgba(120,144,156,0.25)' }} />
                  )}
                </Box>
              );
            })}
          </Paper>
        )}

        {/* /findvessel autocomplete dropdown — sits above the chat panel */}
        {open && suggestions.length > 0 && (
          <Paper
            elevation={10}
            sx={{
              position: 'absolute',
              bottom: 'calc(100% + 6px)',
              left: 0,
              width: dim.width,
              zIndex: 1410,
              background: theme => theme.palette.mode === 'dark' ? '#0D2235' : '#fff',
              border: '1px solid rgba(41,182,246,0.35)',
              borderRadius: 1.5,
              overflow: 'hidden',
              maxHeight: 320,
              overflowY: 'auto',
            }}
          >
            {/* Dropdown header */}
            <Box sx={{
              px: 1.5, py: 0.75,
              borderBottom: '1px solid rgba(41,182,246,0.12)',
              display: 'flex', alignItems: 'center', gap: 1,
              background: theme => theme.palette.mode === 'dark'
                ? 'rgba(13,34,53,0.9)' : 'rgba(41,182,246,0.05)',
            }}>
              <MyLocationIcon sx={{ fontSize: 13, color: '#29B6F6' }} />
              <Typography variant="caption" sx={{ color: '#29B6F6', fontWeight: 700, fontSize: '0.67rem', letterSpacing: '0.07em' }}>
                /findvessel — {suggestions.length} vessel{suggestions.length !== 1 ? 's' : ''} · ↑↓ navigate · Enter to zoom
              </Typography>
            </Box>

            {/* Vessel rows */}
            {suggestions.map((s, idx) => {
              const isTracked = s.kind === 'tracked';
              const v = s.vessel;
              const iconColor = isTracked
                ? THREAT_COLOR[(v as Vessel).threatLevel]
                : '#29B6F6';
              const aisLabel = isTracked
                ? (v as Vessel).aisStatus.toUpperCase()
                : 'ACTIVE';
              return (
                <Box
                  key={isTracked ? (v as Vessel).id : `bg-${v.name}-${idx}`}
                  onClick={() => executeFindVessel(s)}
                  sx={{
                    px: 1.5, py: 0.85,
                    display: 'flex', alignItems: 'center', gap: 1.25,
                    cursor: 'pointer',
                    background: idx === suggestionIdx
                      ? 'rgba(41,182,246,0.12)'
                      : 'transparent',
                    borderBottom: '1px solid',
                    borderColor: theme => theme.palette.mode === 'dark'
                      ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)',
                    transition: 'background 0.1s',
                    '&:hover': { background: 'rgba(41,182,246,0.08)' },
                    '&:last-child': { borderBottom: 'none' },
                  }}
                >
                  <DirectionsBoatIcon sx={{ fontSize: 15, color: iconColor, flexShrink: 0 }} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="caption" fontWeight={700} display="block" noWrap sx={{ fontSize: '0.76rem' }}>
                      {v.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.64rem' }}>
                      {v.flag} · {v.type} · {aisLabel}
                    </Typography>
                  </Box>
                  {isTracked ? (
                    <Chip
                      label={(v as Vessel).threatLevel.toUpperCase()}
                      size="small"
                      sx={{
                        fontSize: '0.55rem', height: 14, fontWeight: 700, flexShrink: 0,
                        color: THREAT_COLOR[(v as Vessel).threatLevel],
                        background: `${THREAT_COLOR[(v as Vessel).threatLevel]}18`,
                        border: `1px solid ${THREAT_COLOR[(v as Vessel).threatLevel]}33`,
                      }}
                    />
                  ) : (
                    <Chip
                      label="TRAFFIC"
                      size="small"
                      sx={{
                        fontSize: '0.55rem', height: 14, fontWeight: 700, flexShrink: 0,
                        color: '#546E7A',
                        background: 'rgba(84,110,122,0.12)',
                        border: '1px solid rgba(84,110,122,0.25)',
                      }}
                    />
                  )}
                </Box>
              );
            })}
          </Paper>
        )}

        {/* Chat panel */}
        <Collapse
          in={open}
          sx={{ transformOrigin: 'bottom right' }}
        >
        <Paper
          data-tour-id="c3-chat-panel"
          elevation={12}
          sx={{
            width: dim.width,
            height: dim.height,
            display: 'flex',
            flexDirection: 'column',
            background: theme => theme.palette.mode === 'dark' ? '#0E0E0E' : '#F5F9FE',
            border: '1px solid rgba(41,182,246,0.25)',
            borderRadius: 2,
            overflow: 'hidden',
            transition: 'width 0.25s ease, height 0.25s ease',
          }}
        >
          {/* Header */}
          <Box sx={{
            display: 'flex', alignItems: 'center', gap: 1, px: 1.5, py: 1,
            background: theme => theme.palette.mode === 'dark'
              ? 'linear-gradient(90deg, #0D2235 0%, #071829 100%)'
              : 'linear-gradient(90deg, rgba(13,71,161,0.08) 0%, rgba(0,119,131,0.06) 100%)',
            borderBottom: theme => `1px solid ${theme.palette.mode === 'dark' ? 'rgba(41,182,246,0.2)' : 'rgba(41,182,246,0.18)'}`,
            flexShrink: 0,
          }}>
            <Avatar sx={{ width: 28, height: 28, background: 'linear-gradient(135deg, #1565C0, #0097A7)' }}>
              <AutoAwesomeIcon sx={{ fontSize: 14 }} />
            </Avatar>
            <Box sx={{ flex: 1 }}>
              <Typography variant="caption" fontWeight={700} sx={{ color: '#29B6F6', display: 'block', lineHeight: 1.2 }}>
                C3 Assistant
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.62rem' }}>
                {state.c3Messages.length} messages
                {state.c3Messages.filter(m => m.role === 'assistant' && m.recommendation?.status === 'pending').length > 0 &&
                  ` · ${state.c3Messages.filter(m => m.role === 'assistant' && m.recommendation?.status === 'pending').length} pending`}
              </Typography>
            </Box>

            {/* Expand / collapse size toggle */}
            <Tooltip title={expanded ? 'Compact view' : 'Expand'}>
              <IconButton size="small"
                sx={{ color: theme => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.45)' }}
                onClick={() => setExpanded(e => !e)}>
                {expanded
                  ? <CloseFullscreenIcon sx={{ fontSize: 16 }} />
                  : <OpenInFullIcon sx={{ fontSize: 16 }} />}
              </IconButton>
            </Tooltip>

            {/* Close */}
            <IconButton size="small"
              sx={{ color: theme => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.45)' }}
              onClick={() => setOpen(false)}>
              <CloseIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Box>

          {/* Messages */}
          <Box data-tour-id="c3-messages" ref={messagesContainerRef} sx={{ flex: 1, overflow: 'auto', p: 1.5 }}>
            {state.c3Messages.length === 0 ? (
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 1.5 }}>
                <Avatar sx={{ width: 40, height: 40, background: 'linear-gradient(135deg, #1565C0, #0097A7)' }}>
                  <AutoAwesomeIcon />
                </Avatar>
                <Typography variant="caption" color="text.secondary" textAlign="center" sx={{ lineHeight: 1.6, maxWidth: 260 }}>
                  C3 Assistant monitors threats, analyses news, and proposes new detection rules. Start the demo or ask a question.
                </Typography>
              </Box>
            ) : (
              state.c3Messages.map(msg => (
                <MiniMessage key={msg.id} msg={msg} highlighted={msg.id === highlightedMsgId} />
              ))
            )}
            {streamingState && (
              <StreamingBubble content={streamingState.partialContent} />
            )}
            <div ref={messagesEndRef} />
          </Box>

          {/* Input */}
          <Box data-tour-id="c3-input" sx={{ p: 1, borderTop: '1px solid', borderColor: 'divider', flexShrink: 0 }}>
            <TextField
              fullWidth
              size="small"
              placeholder={isLoading ? 'C3 Assistant is responding…' : 'Ask C3 Assistant… or /findvessel · /findvesselflag'}
              value={input}
              inputRef={inputRef}
              disabled={isLoading}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                // /findvesselflag keyboard navigation
                if (flagSuggestions.length > 0) {
                  if (e.key === 'ArrowDown') { e.preventDefault(); setFlagSuggestionIdx(i => Math.min(i + 1, flagSuggestions.length - 1)); return; }
                  if (e.key === 'ArrowUp')   { e.preventDefault(); setFlagSuggestionIdx(i => Math.max(i - 1, 0)); return; }
                  if (e.key === 'Tab') {
                    e.preventDefault();
                    const s = flagSuggestionIdx >= 0 ? flagSuggestions[flagSuggestionIdx] : flagSuggestions[0];
                    if (s) setInput(`${FINDVESSELFLAG_PREFIX}${s.country}`);
                    return;
                  }
                  if (e.key === 'Escape') { e.preventDefault(); setInput(''); return; }
                }
                // /findvessel keyboard navigation
                if (suggestions.length > 0) {
                  if (e.key === 'ArrowDown') { e.preventDefault(); setSuggestionIdx(i => Math.min(i + 1, suggestions.length - 1)); return; }
                  if (e.key === 'ArrowUp')   { e.preventDefault(); setSuggestionIdx(i => Math.max(i - 1, 0)); return; }
                  if (e.key === 'Tab') {
                    e.preventDefault();
                    const s = suggestionIdx >= 0 ? suggestions[suggestionIdx] : suggestions[0];
                    if (s) setInput(`${FINDVESSEL_PREFIX}${s.vessel.name}`);
                    return;
                  }
                  if (e.key === 'Escape') { e.preventDefault(); setInput(''); return; }
                }
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
              }}
              multiline
              maxRows={4}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={handleSend} disabled={!input.trim() || isLoading}
                      sx={{ color: input.trim() && !isLoading ? 'primary.main' : 'text.disabled' }}>
                      <SendIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                  </InputAdornment>
                ),
                sx: { fontSize: '0.82rem' },
              }}
            />
          </Box>
        </Paper>
        </Collapse>
      </Box>{/* end outer fixed wrapper */}

      {/* FAB */}
      <Tooltip title={open ? 'Close C3 Assistant' : 'Open C3 Assistant'} placement="left">
        <Box
          data-tour-id="c3-fab"
          onClick={() => setOpen(o => !o)}
          sx={{
            position: 'fixed',
            bottom: 20,
            right: 20,
            zIndex: 1400,
            width: 52,
            height: 52,
            borderRadius: '50%',
            background: open
              ? theme => theme.palette.mode === 'dark' ? 'rgba(10,10,10,0.9)' : 'rgba(230,240,255,0.95)'
              : 'linear-gradient(135deg, #1565C0, #0097A7)',
            border: open ? '2px solid rgba(41,182,246,0.4)' : '2px solid rgba(41,182,246,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 4px 20px rgba(0,151,167,0.4)',
            transition: 'all 0.2s ease',
            '&:hover': {
              transform: 'scale(1.08)',
              boxShadow: '0 6px 24px rgba(0,151,167,0.6)',
            },
          }}
        >
          <Badge
            badgeContent={unreadCount}
            color="error"
            sx={{ '& .MuiBadge-badge': { fontSize: '0.6rem', minWidth: 16, height: 16 } }}
          >
            <AutoAwesomeIcon sx={{ color: '#fff', fontSize: 22 }} />
          </Badge>
        </Box>
      </Tooltip>
    </>
  );
}
