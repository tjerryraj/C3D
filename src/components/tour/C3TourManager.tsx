import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Paper, Typography, IconButton, Button, Avatar, LinearProgress,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { useApp } from '../../context/AppContext';

// ── Tour step definitions ─────────────────────────────────────────────────────
interface TourStep {
  title: string;
  body: string;
  /** CSS selector for the spotlight target; null = no spotlight, centred card */
  target: string | null;
  /** Which side of the target the tooltip card appears on */
  position: 'left' | 'right' | 'top' | 'bottom' | 'center';
  /** Extra breathing room around the spotlight cutout (px) */
  padding?: number;
  /** If set, navigate to this route before showing the step */
  route?: string;
}

const STEPS: TourStep[] = [
  // ── Core chat interface ────────────────────────────────────────────────────
  {
    title: 'C3 Assistant — Feature Tour',
    body: 'This tour introduces every C3 Assistant feature across the entire application — the chat interface, vessel commands, map filters, alert investigation, intelligence analysis, rule recommendations, boarding reports, and information gap analysis.\n\nUse the arrows or ← → keys to navigate. Press Esc or Stop at any time.',
    target: null,
    position: 'center',
    route: '/',
  },
  {
    title: '① Opening the C3 Assistant',
    body: 'This glowing button in the bottom-right corner opens the C3 Assistant chat panel — available in every module. The red badge shows the number of unread messages from C3.',
    target: '[data-tour-id="c3-fab"]',
    position: 'left',
    padding: 10,
  },
  {
    title: '② The Chat Interface',
    body: 'C3 monitors all tracked vessels in real time, analyses intelligence feeds, and proposes improvements to your detection framework. Ask it anything in natural language — piracy patterns, sanctions evasion, cable threats, or specific vessel profiles.',
    target: '[data-tour-id="c3-chat-panel"]',
    position: 'left',
    padding: 6,
  },
  {
    title: '③ Colour-Coded Message Types',
    body: 'Each C3 response is colour-coded so you can scan the conversation at a glance:\n\n  🟠 Orange  —  Alert investigation\n  🟣 Purple  —  News briefing\n  🔵 Blue      —  Rule / scenario recommendation\n  🔴 Red        —  Boarding operations report\n  ○ Default  —  General response\n\nA badge label above each bubble identifies the type.',
    target: '[data-tour-id="c3-messages"]',
    position: 'left',
    padding: 4,
  },
  {
    title: '④ Vessel Search & Flag Filters',
    body: 'Type /findvessel [name] to search all vessels on the map — tracked VOIs and background traffic — then zoom directly to that vessel and open its detail panel.\n\nType /findvesselflag [country] to filter the map so only vessels flying that flag are visible. Multiple flag filters can be stacked and cleared from the widget in the top-left of the map.',
    target: '[data-tour-id="c3-input"]',
    position: 'top',
    padding: 6,
  },
  // ── Dashboard-integrated features ──────────────────────────────────────────
  {
    title: '⑤ Alert Investigation',
    body: 'The Alert Feed (top-right) lists anomaly detections and incidents in real time. Click Investigate on any alert to ask C3 for deep contextual analysis — including threat assessment, pattern matching, and prioritised response actions.\n\nAlready-investigated alerts show View investigation for quick navigation back to C3\'s analysis in the chat.',
    target: '[data-tour-id="alert-feed"]',
    position: 'left',
    padding: 4,
  },
  {
    title: '⑥ Live Notification Popup',
    body: 'Whenever C3 sends a new message, a compact notification popup appears just above the chat button. For recommendation messages you can Accept or Reject directly from the popup — no need to open the full chat panel.\n\nClose the popup to dismiss it; the message remains readable in the chat history.',
    target: '[data-tour-id="c3-notification"]',
    position: 'left',
    padding: 6,
  },
  // ── Module-specific features ───────────────────────────────────────────────
  {
    title: '⑦ Intelligence Feed Analysis',
    body: 'Every article in the Intelligence Feed includes a C3 Assistant Analysis — a contextual summary linking the article to active vessels, threat scenarios, and your detection framework.\n\nThe C3 Intelligence Summary panel (right column) synthesises key trends across all recent reports, giving you a strategic picture without reading every article.',
    target: '[data-tour-id="news-c3-summary"]',
    position: 'left',
    padding: 6,
    route: '/news',
  },
  {
    title: '⑧ Anomaly Rule Recommendations',
    body: 'After identifying evasion patterns or detection gaps, C3 proposes new detection rules or threshold adjustments — each with a detailed rationale tied to observed vessel behaviour.\n\nRecommendations appear here in the Anomaly Detection Rules module, and also in the chat panel and notification popup. Accept or Reject them from any of those three locations.',
    target: '[data-tour-id="anomaly-c3-recs"]',
    position: 'left',
    padding: 6,
    route: '/anomaly',
  },
  {
    title: '⑨ Boarding Operations Report',
    body: 'In the VVOCC module, open any tracked vessel\'s detail view and click Generate Boarding Report. C3 compiles a full pre-boarding intelligence pack — vessel identity, crew manifest, cargo declarations, port history, active anomalies, and a complete threat assessment — and posts a downloadable PDF link directly in the chat.',
    target: '[data-tour-id="boarding-report-btn"]',
    position: 'bottom',
    padding: 8,
    route: '/entities',
  },
  {
    title: '⑩ Information Gap Analysis',
    body: 'The Information Gap module is driven entirely by C3 Assistant. C3 scans your vessel tracking data, intelligence feeds, and detection history to identify critical missing information — AIS gaps, unverified cargo, unknown ownership chains, and collection shortfalls.\n\nEach gap entry includes a C3 analysis with the intelligence requirement and a recommended collection action.',
    target: '[data-tour-id="gap-page-header"]',
    position: 'bottom',
    padding: 6,
    route: '/gaps',
  },
  // ── Wrap-up ────────────────────────────────────────────────────────────────
  {
    title: '✓ Tour Complete',
    body: 'You now know all the C3 Assistant features across the application.\n\nStart Demo Mode from the top bar to watch C3 respond to a live threat scenario — AIS dark periods, cable-corridor proximity, shadow fleet cross-matching, and automated intelligence briefings — in real time.',
    target: null,
    position: 'center',
    route: '/',
  },
];

const CARD_WIDTH      = 330;
const CARD_GAP        = 18;
const CARD_HEIGHT_EST = 360;

// ── Spotlight SVG overlay ─────────────────────────────────────────────────────
interface SpotlightProps {
  rect: DOMRect | null;
  padding: number;
  vw: number;
  vh: number;
}

function Spotlight({ rect, padding, vw, vh }: SpotlightProps) {
  if (!rect) {
    return (
      <Box
        component="svg"
        sx={{ position: 'fixed', inset: 0, zIndex: 9000, pointerEvents: 'none' }}
        width={vw} height={vh}
      >
        <rect width={vw} height={vh} fill="rgba(0,0,0,0.72)" />
      </Box>
    );
  }

  const x = Math.max(0, rect.left - padding);
  const y = Math.max(0, rect.top  - padding);
  const w = rect.width  + padding * 2;
  const h = rect.height + padding * 2;
  const r = 6;

  return (
    <>
      <Box
        component="svg"
        sx={{ position: 'fixed', inset: 0, zIndex: 9000, pointerEvents: 'none' }}
        width={vw} height={vh}
      >
        <defs>
          <mask id="c3-tour-mask">
            <rect width={vw} height={vh} fill="white" />
            <rect x={x} y={y} width={w} height={h} fill="black" rx={r} ry={r} />
          </mask>
        </defs>
        <rect width={vw} height={vh} fill="rgba(0,0,0,0.72)" mask="url(#c3-tour-mask)" />
      </Box>
      <Box sx={{
        position: 'fixed',
        top: y, left: x, width: w, height: h,
        border: '2px solid #29B6F6',
        borderRadius: `${r}px`,
        boxShadow: '0 0 0 4px rgba(41,182,246,0.18), 0 0 24px rgba(41,182,246,0.35)',
        zIndex: 9001,
        pointerEvents: 'none',
        transition: 'top 0.3s ease, left 0.3s ease, width 0.3s ease, height 0.3s ease',
      }} />
    </>
  );
}

// ── Tooltip card positioning ──────────────────────────────────────────────────
function cardSx(
  rect: DOMRect | null,
  position: TourStep['position'],
  vw: number,
  vh: number,
): React.CSSProperties {
  if (!rect || position === 'center') {
    return { position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)' };
  }

  const clampLeft = (l: number) => Math.max(8, Math.min(l, vw - CARD_WIDTH - 8));
  const anchorTop = (t: number): React.CSSProperties =>
    t > vh * 0.55
      ? { bottom: Math.max(8, vh - rect.bottom) }
      : { top: Math.max(8, t) };

  switch (position) {
    case 'left':
      return { position: 'fixed', left: clampLeft(rect.left - CARD_WIDTH - CARD_GAP), ...anchorTop(rect.top) };
    case 'right':
      return { position: 'fixed', left: clampLeft(rect.right + CARD_GAP), ...anchorTop(rect.top) };
    case 'top': {
      const bottom = vh - rect.top + CARD_GAP;
      return { position: 'fixed', left: clampLeft(rect.left + (rect.width - CARD_WIDTH) / 2), bottom: Math.max(8, bottom) };
    }
    case 'bottom': {
      const top = rect.bottom + CARD_GAP;
      return { position: 'fixed', left: clampLeft(rect.left + (rect.width - CARD_WIDTH) / 2), top: Math.min(top, vh - CARD_HEIGHT_EST - 8) };
    }
  }
}

// ── Main tour manager ─────────────────────────────────────────────────────────
export default function C3TourManager() {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();
  const { tourActive, tourStep } = state;

  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [vw, setVw] = useState(window.innerWidth);
  const [vh, setVh] = useState(window.innerHeight);
  const measureScheduled = useRef<ReturnType<typeof setTimeout> | null>(null);

  const step       = STEPS[tourStep] ?? STEPS[0];
  const totalSteps = STEPS.length;

  // Re-measure target rect
  const measureTarget = useCallback(() => {
    if (!tourActive) return;
    const el = step.target ? document.querySelector(step.target) : null;
    setTargetRect(el ? el.getBoundingClientRect() : null);
  }, [tourActive, step.target]);

  const scheduleMeasure = useCallback((delayMs: number) => {
    if (measureScheduled.current) clearTimeout(measureScheduled.current);
    measureScheduled.current = setTimeout(measureTarget, delayMs);
  }, [measureTarget]);

  // When step changes: navigate (if needed) then measure
  useEffect(() => {
    if (!tourActive) { setTargetRect(null); return; }

    if (step.route) {
      navigate(step.route);
      // Allow the new page to fully mount before measuring
      scheduleMeasure(650);
    } else {
      scheduleMeasure(280);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tourActive, tourStep]);

  // Window resize → refresh viewport + re-measure
  useEffect(() => {
    const handler = () => {
      setVw(window.innerWidth);
      setVh(window.innerHeight);
      scheduleMeasure(60);
    };
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, [scheduleMeasure]);

  // Keyboard navigation
  useEffect(() => {
    if (!tourActive) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') goNext();
      if (e.key === 'ArrowLeft'  || e.key === 'ArrowUp')   goPrev();
      if (e.key === 'Escape') stopTour();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tourActive, tourStep]);

  if (!tourActive) return null;

  const stopTour = () => dispatch({ type: 'SET_TOUR_ACTIVE', payload: false });
  const goNext   = () => {
    if (tourStep < totalSteps - 1) dispatch({ type: 'SET_TOUR_STEP', payload: tourStep + 1 });
    else stopTour();
  };
  const goPrev = () => {
    if (tourStep > 0) dispatch({ type: 'SET_TOUR_STEP', payload: tourStep - 1 });
  };

  const cs = cardSx(targetRect, step.position, vw, vh);

  return (
    <>
      <Spotlight rect={targetRect} padding={step.padding ?? 8} vw={vw} vh={vh} />

      <Paper
        elevation={24}
        sx={{
          ...cs,
          zIndex: 9002,
          width: CARD_WIDTH,
          maxWidth: 'calc(100vw - 16px)',
          background: theme => theme.palette.mode === 'dark'
            ? 'rgba(6,20,36,0.98)' : 'rgba(255,255,255,0.99)',
          border: '1px solid rgba(41,182,246,0.35)',
          borderLeft: '3px solid #29B6F6',
          borderRadius: 1.5,
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <Box sx={{ px: 2, pt: 1.75, pb: 0, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Avatar sx={{ width: 22, height: 22, background: 'linear-gradient(135deg,#1565C0,#0097A7)', flexShrink: 0 }}>
              <AutoAwesomeIcon sx={{ fontSize: 12 }} />
            </Avatar>
            <Typography variant="caption" fontWeight={700}
              sx={{ color: '#29B6F6', fontSize: '0.66rem', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              C3 Feature Tour
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Typography variant="caption" color="text.disabled" sx={{ fontSize: '0.62rem', mt: 0.15 }}>
              {tourStep + 1} / {totalSteps}
            </Typography>
            <IconButton size="small" onClick={stopTour} sx={{ p: 0.25, ml: 0.25 }}>
              <CloseIcon sx={{ fontSize: 14 }} />
            </IconButton>
          </Box>
        </Box>

        {/* Progress bar */}
        <Box sx={{ px: 2, pt: 1 }}>
          <LinearProgress
            variant="determinate"
            value={((tourStep + 1) / totalSteps) * 100}
            sx={{
              height: 2, borderRadius: 1,
              background: 'rgba(41,182,246,0.12)',
              '& .MuiLinearProgress-bar': { background: 'linear-gradient(90deg,#1565C0,#29B6F6)' },
            }}
          />
        </Box>

        {/* Content */}
        <Box sx={{ px: 2, pt: 1.5, pb: 2 }}>
          <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 0.9, fontSize: '0.88rem', lineHeight: 1.3 }}>
            {step.title}
          </Typography>
          <Typography variant="caption" color="text.secondary"
            sx={{ lineHeight: 1.75, fontSize: '0.76rem', whiteSpace: 'pre-wrap', display: 'block', mb: 2 }}>
            {step.body}
          </Typography>

          {/* Navigation */}
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Button
              size="small" onClick={stopTour}
              sx={{ fontSize: '0.65rem', color: 'text.disabled', textTransform: 'none',
                    minWidth: 0, px: 0.75, py: 0.4, '&:hover': { color: '#EF5350' } }}
            >
              Stop tour
            </Button>
            <Box sx={{ display: 'flex', gap: 0.75 }}>
              {tourStep > 0 && (
                <Button
                  size="small" variant="outlined" onClick={goPrev}
                  startIcon={<ArrowBackIcon sx={{ fontSize: 13 }} />}
                  sx={{ fontSize: '0.7rem', py: 0.4, px: 1.25, minWidth: 0,
                        borderColor: 'rgba(41,182,246,0.35)', color: 'text.secondary',
                        '&:hover': { borderColor: '#29B6F6' } }}
                >
                  Back
                </Button>
              )}
              <Button
                size="small" variant="contained" onClick={goNext}
                endIcon={tourStep < totalSteps - 1 ? <ArrowForwardIcon sx={{ fontSize: 13 }} /> : undefined}
                sx={{
                  fontSize: '0.7rem', py: 0.4, px: 1.5, minWidth: 0,
                  background: 'linear-gradient(135deg,#1565C0,#0097A7)', boxShadow: 'none',
                  '&:hover': { background: 'linear-gradient(135deg,#1976D2,#00ACC1)', boxShadow: 'none' },
                }}
              >
                {tourStep < totalSteps - 1 ? 'Next' : 'Finish'}
              </Button>
            </Box>
          </Box>

          <Typography variant="caption" color="text.disabled"
            sx={{ fontSize: '0.58rem', display: 'block', mt: 1, textAlign: 'center' }}>
            ← → arrow keys to navigate · Esc to stop
          </Typography>
        </Box>
      </Paper>
    </>
  );
}
