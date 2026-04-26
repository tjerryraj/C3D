import { useState, useRef, useEffect } from 'react';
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
import { format } from 'date-fns';
import { useApp } from '../../context/AppContext';
import type { C3Message, RuleRecommendation, AnomalyRule, ThreatScenario } from '../../types';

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

// ── Message bubble ────────────────────────────────────────────────────────────
function MiniMessage({ msg }: { msg: C3Message }) {
  const isAssistant = msg.role === 'assistant';
  const renderContent = (text: string) => text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: isAssistant ? 'row' : 'row-reverse', gap: 1, mb: 1.5 }}>
      <Avatar sx={{
        width: 26, height: 26, flexShrink: 0, mt: 0.25,
        background: isAssistant
          ? 'linear-gradient(135deg, #1565C0, #0097A7)'
          : theme => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(21,101,192,0.15)',
      }}>
        {isAssistant ? <AutoAwesomeIcon sx={{ fontSize: 13 }} /> : <PersonIcon sx={{ fontSize: 13 }} />}
      </Avatar>
      <Box sx={{ flex: 1, maxWidth: '88%' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.35, flexDirection: isAssistant ? 'row' : 'row-reverse' }}>
          <Typography variant="caption" fontWeight={700} sx={{ color: isAssistant ? '#29B6F6' : 'text.secondary', fontSize: '0.68rem' }}>
            {isAssistant ? 'C3 Assistant' : 'You'}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.disabled', fontSize: '0.62rem' }}>
            {format(new Date(msg.timestamp), 'HH:mm')}
          </Typography>
        </Box>
        <Paper sx={{
          p: 1,
          background: isAssistant
            ? theme => theme.palette.mode === 'dark' ? 'rgba(13,43,69,0.85)' : 'rgba(41,182,246,0.07)'
            : theme => theme.palette.mode === 'dark' ? 'rgba(21,101,192,0.2)' : 'rgba(21,101,192,0.12)',
          border: isAssistant
            ? theme => theme.palette.mode === 'dark' ? '1px solid rgba(41,182,246,0.18)' : '1px solid rgba(41,182,246,0.25)'
            : theme => theme.palette.mode === 'dark' ? '1px solid rgba(21,101,192,0.3)' : '1px solid rgba(21,101,192,0.25)',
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
      </Box>
    </Box>
  );
}

// ── Panel dimensions ──────────────────────────────────────────────────────────
const COMPACT  = { width: 360, height: 500 } as const;
const EXPANDED = { width: 620, height: 720 } as const;

// ── Main floating chat ────────────────────────────────────────────────────────
export default function C3FloatingChat() {
  const { state, sendC3Message } = useApp();
  const [open, setOpen]           = useState(false);
  const [expanded, setExpanded]   = useState(false);
  const [input, setInput]         = useState('');

  // Track how many messages were seen the last time the panel was open
  const [lastSeenCount, setLastSeenCount] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Unread = messages received while the panel was closed
  const unreadCount = Math.max(0, state.c3Messages.length - lastSeenCount);

  // When the panel opens: mark all current messages as read
  useEffect(() => {
    if (open) {
      setLastSeenCount(state.c3Messages.length);
    }
  }, [open, state.c3Messages.length]);

  // Scroll to bottom when new messages arrive (while open)
  useEffect(() => {
    if (open && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [state.c3Messages, open]);

  const handleSend = () => {
    const text = input.trim();
    if (!text) return;
    setInput('');
    sendC3Message(text);
  };

  const dim = expanded ? EXPANDED : COMPACT;

  return (
    <>
      {/* Chat panel */}
      <Collapse
        in={open}
        sx={{
          position: 'fixed',
          bottom: 80,
          right: 20,
          zIndex: 1400,
          transformOrigin: 'bottom right',
        }}
      >
        <Paper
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
          <Box sx={{ flex: 1, overflow: 'auto', p: 1.5 }}>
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
              state.c3Messages.map(msg => <MiniMessage key={msg.id} msg={msg} />)
            )}
            <div ref={messagesEndRef} />
          </Box>

          {/* Input */}
          <Box sx={{ p: 1, borderTop: '1px solid', borderColor: 'divider', flexShrink: 0 }}>
            <TextField
              fullWidth
              size="small"
              placeholder="Ask C3 Assistant…"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
              multiline
              maxRows={4}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={handleSend} disabled={!input.trim()}
                      sx={{ color: input.trim() ? 'primary.main' : 'text.disabled' }}>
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

      {/* FAB */}
      <Tooltip title={open ? 'Close C3 Assistant' : 'Open C3 Assistant'} placement="left">
        <Box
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
