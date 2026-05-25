import { useState, useRef, useEffect, useMemo } from 'react';
import {
  Box, Typography, Paper, TextField, IconButton, Chip, Button,
  Divider, Avatar, Card, CardContent, CardActions, Tooltip,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import EditIcon from '@mui/icons-material/Edit';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import PersonIcon from '@mui/icons-material/Person';
import { useApp } from '../../context/AppContext';
import { useC3Stream } from '../../hooks/useC3Stream';
import type { C3Message, RuleRecommendation, AnomalyRule, ThreatScenario } from '../../types';
import { format } from 'date-fns';

function RecommendationCard({
  recommendation,
  messageId,
}: {
  recommendation: RuleRecommendation;
  messageId: string;
}) {
  const { dispatch, acceptRecommendation, rejectRecommendation } = useApp();
  const [accepted, setAccepted] = useState(false);
  const [rejected, setRejected] = useState(false);

  const handleAccept = () => {
    setAccepted(true);
    acceptRecommendation(messageId, recommendation);

    if (recommendation.type === 'new_rule') {
      const ruleDetails = recommendation.details as Partial<AnomalyRule>;
      dispatch({
        type: 'ADD_ANOMALY_RULE',
        payload: {
          id: ruleDetails.id ?? `rule_c3_${Date.now()}`,
          name: ruleDetails.name ?? recommendation.title,
          description: ruleDetails.description ?? recommendation.rationale,
          category: ruleDetails.category ?? 'operational',
          weight: ruleDetails.weight ?? 75,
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
      const scenarioDetails = recommendation.details as Partial<ThreatScenario>;
      dispatch({
        type: 'ADD_THREAT_SCENARIO',
        payload: {
          id: scenarioDetails.id ?? `scenario_c3_${Date.now()}`,
          name: scenarioDetails.name ?? recommendation.title,
          description: scenarioDetails.description ?? recommendation.rationale,
          icon: (scenarioDetails as { icon?: string }).icon ?? '🔍',
          color: (scenarioDetails as { color?: string }).color ?? '#7B1FA2',
          ruleWeights: (scenarioDetails as { ruleWeights?: Record<string, number> }).ruleWeights ?? {},
          thresholds: (scenarioDetails as { thresholds?: { low: number; medium: number; high: number; critical: number } }).thresholds ?? { low: 30, medium: 55, high: 80, critical: 110 },
          enabled: true,
          isNew: true,
          recommendedBy: 'c3',
          lastModified: new Date().toISOString(),
        },
      });
    }
  };

  const handleReject = () => {
    setRejected(true);
    rejectRecommendation(messageId);
  };

  if (accepted) {
    return (
      <Card sx={{ mt: 1.5, border: '1px solid rgba(102,187,106,0.4)', background: 'rgba(102,187,106,0.08)' }}>
        <CardContent sx={{ p: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CheckCircleIcon sx={{ color: '#66BB6A', fontSize: 18 }} />
            <Typography variant="caption" sx={{ color: '#66BB6A', fontWeight: 600 }}>
              Accepted — added to active ruleset
            </Typography>
          </Box>
        </CardContent>
      </Card>
    );
  }

  if (rejected) {
    return (
      <Card sx={{ mt: 1.5, border: '1px solid rgba(239,83,80,0.3)', background: 'rgba(239,83,80,0.06)' }}>
        <CardContent sx={{ p: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CancelIcon sx={{ color: '#EF5350', fontSize: 18 }} />
            <Typography variant="caption" sx={{ color: '#EF5350', fontWeight: 600 }}>
              Rejected — logged for review
            </Typography>
          </Box>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card sx={{ mt: 1.5, border: '1px solid rgba(41,182,246,0.35)', background: 'rgba(41,182,246,0.06)' }}>
      <CardContent sx={{ p: 1.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <Chip
            label={recommendation.type === 'new_rule' ? 'NEW RULE' : recommendation.type === 'new_scenario' ? 'NEW SCENARIO' : 'MODIFICATION'}
            size="small"
            color="primary"
            sx={{ fontSize: '0.62rem', fontWeight: 700 }}
          />
          <Typography variant="subtitle2" fontWeight={700}>{recommendation.title}</Typography>
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1, lineHeight: 1.5 }}>
          {recommendation.rationale}
        </Typography>

        {recommendation.type === 'new_rule' && (
          <Box sx={{ mb: 1 }}>
            {['weight', 'category'].map(field => {
              const val = (recommendation.details as Record<string, unknown>)[field];
              return val ? (
                <Box key={field} sx={{ display: 'flex', gap: 1, mb: 0.3 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ minWidth: 60 }}>{field}:</Typography>
                  <Typography variant="caption" fontWeight={600}>{String(val)}</Typography>
                </Box>
              ) : null;
            })}
          </Box>
        )}
      </CardContent>
      <CardActions sx={{ px: 1.5, pb: 1.5, gap: 1 }}>
        <Button
          startIcon={<CheckCircleIcon />}
          variant="contained"
          color="success"
          size="small"
          onClick={handleAccept}
          sx={{ fontSize: '0.72rem', fontWeight: 700 }}
        >
          Accept
        </Button>
        <Button
          startIcon={<CancelIcon />}
          variant="outlined"
          color="error"
          size="small"
          onClick={handleReject}
          sx={{ fontSize: '0.72rem' }}
        >
          Reject
        </Button>
        <Button
          startIcon={<EditIcon />}
          variant="outlined"
          size="small"
          sx={{ fontSize: '0.72rem' }}
        >
          Modify
        </Button>
      </CardActions>
    </Card>
  );
}

function StreamingBubble({ content }: { content: string }) {
  const renderContent = (text: string) => text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part
  );
  return (
    <Box sx={{ display: 'flex', flexDirection: 'row', gap: 1.5, mb: 2 }}>
      <Avatar sx={{ width: 32, height: 32, flexShrink: 0, background: 'linear-gradient(135deg, #1565C0, #0097A7)', mt: 0.5 }}>
        <AutoAwesomeIcon sx={{ fontSize: 16 }} />
      </Avatar>
      <Box sx={{ flex: 1, maxWidth: '85%' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
          <Typography variant="caption" fontWeight={700} sx={{ color: '#29B6F6' }}>C3 Assistant</Typography>
          <Box sx={{ display: 'flex', gap: '3px', alignItems: 'center' }}>
            {[0, 1, 2].map(i => (
              <Box key={i} sx={{
                width: 5, height: 5, borderRadius: '50%', background: '#29B6F6',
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
          p: 1.5,
          background: 'rgba(13,43,69,0.8)',
          border: '1px solid rgba(41,182,246,0.2)',
          borderRadius: '4px 12px 12px 12px',
        }}>
          <Typography variant="body2" sx={{ lineHeight: 1.7, fontSize: '0.82rem', whiteSpace: 'pre-wrap' }}>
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

function MessageBubble({ msg }: { msg: C3Message }) {
  const isAssistant = msg.role === 'assistant';

  const renderContent = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, i) =>
      part.startsWith('**') && part.endsWith('**')
        ? <strong key={i}>{part.slice(2, -2)}</strong>
        : part
    );
  };

  return (
    <Box sx={{
      display: 'flex',
      flexDirection: isAssistant ? 'row' : 'row-reverse',
      gap: 1.5,
      mb: 2,
    }}>
      <Avatar sx={{
        width: 32, height: 32, flexShrink: 0,
        background: isAssistant ? 'linear-gradient(135deg, #1565C0, #0097A7)' : 'rgba(255,255,255,0.1)',
        mt: 0.5,
      }}>
        {isAssistant ? <AutoAwesomeIcon sx={{ fontSize: 16 }} /> : <PersonIcon sx={{ fontSize: 16 }} />}
      </Avatar>

      <Box sx={{ flex: 1, maxWidth: '85%' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5, flexDirection: isAssistant ? 'row' : 'row-reverse' }}>
          <Typography variant="caption" fontWeight={700} sx={{ color: isAssistant ? '#29B6F6' : 'text.secondary' }}>
            {isAssistant ? 'C3 Assistant' : 'Analyst'}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.65rem' }}>
            {format(new Date(msg.timestamp), 'HH:mm:ss')}
          </Typography>
        </Box>

        <Paper sx={{
          p: 1.5,
          background: isAssistant
            ? 'rgba(13,43,69,0.8)'
            : 'rgba(21,101,192,0.2)',
          border: isAssistant
            ? '1px solid rgba(41,182,246,0.2)'
            : '1px solid rgba(21,101,192,0.3)',
          borderRadius: isAssistant ? '4px 12px 12px 12px' : '12px 4px 12px 12px',
        }}>
          <Typography variant="body2" sx={{ lineHeight: 1.7, fontSize: '0.82rem', whiteSpace: 'pre-wrap' }}>
            {msg.content.split('\n').map((line, i) => (
              <span key={i}>
                {renderContent(line)}
                {i < msg.content.split('\n').length - 1 && <br />}
              </span>
            ))}
          </Typography>
        </Paper>

        {msg.recommendation && msg.recommendation.status === 'pending' && (
          <RecommendationCard recommendation={msg.recommendation} messageId={msg.id} />
        )}
      </Box>
    </Box>
  );
}

export default function C3Assistant() {
  const { state, sendC3Message, commitC3Response } = useApp();
  const { streamingState, isLoading, sendWithStream } = useC3Stream();
  const { c3Messages, vessels, anomalyEvents } = state;
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pendingRecommendations = c3Messages.filter(m => m.recommendation?.status === 'pending').length;
  const conversationHistory = useMemo(() => state.c3Messages, [state.c3Messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [c3Messages, streamingState]);

  const sendMessage = (text?: string) => {
    const content = text ?? input.trim();
    if (!content || isLoading) return;

    sendC3Message(content);
    setInput('');
    sendWithStream(content, state, conversationHistory, (parsed, msgId) => {
      commitC3Response(msgId, parsed.displayContent, parsed.recommendation);
    });
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 120px)' }}>
      {/* Header */}
      <Box sx={{ mb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <AutoAwesomeIcon sx={{ color: '#29B6F6' }} />
            <Typography variant="h5" fontWeight={700}>C3 Assistant</Typography>
            <Chip label="INTELLIGENCE AI" size="small" color="primary" sx={{ fontSize: '0.62rem', fontWeight: 700 }} />
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            AI-powered maritime intelligence. Analyses patterns, proposes rules, and supports threat scenario development.
          </Typography>
        </Box>
        {pendingRecommendations > 0 && (
          <Chip
            label={`${pendingRecommendations} pending recommendation${pendingRecommendations > 1 ? 's' : ''}`}
            color="warning"
            icon={<AutoAwesomeIcon sx={{ fontSize: 14 }} />}
            sx={{ fontWeight: 700 }}
          />
        )}
      </Box>

      {/* Context bar */}
      <Paper sx={{ p: 1.5, mb: 2, display: 'flex', gap: 2, flexWrap: 'wrap', background: 'rgba(41,182,246,0.06)', border: '1px solid rgba(41,182,246,0.15)' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <SmartToyIcon sx={{ fontSize: 14, color: '#29B6F6' }} />
          <Typography variant="caption" fontWeight={600} color="primary">Context</Typography>
        </Box>
        <Typography variant="caption" color="text.secondary">
          Monitoring <strong>{vessels.length}</strong> vessels
        </Typography>
        <Typography variant="caption" color="text.secondary">
          <strong>{anomalyEvents.length}</strong> anomaly events
        </Typography>
        <Typography variant="caption" color="text.secondary">
          <strong>{vessels.filter(v => v.threatLevel === 'critical').length}</strong> critical threats
        </Typography>
        <Typography variant="caption" color="text.secondary">
          <strong>{state.newsArticles.length}</strong> intel reports
        </Typography>
      </Paper>

      {/* Messages */}
      <Box sx={{ flex: 1, overflow: 'auto', pr: 1 }}>
        {c3Messages.length === 0 ? (
          <Box sx={{ py: 6, textAlign: 'center' }}>
            <AutoAwesomeIcon sx={{ fontSize: 48, color: 'primary.main', opacity: 0.4, mb: 2 }} />
            <Typography variant="h6" color="text.secondary" gutterBottom>C3 Assistant Ready</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 400, mx: 'auto', mb: 3 }}>
              Start Demo Mode to see C3 automatically analyse patterns and propose new rules. Or ask me anything about the current maritime picture.
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center', flexWrap: 'wrap' }}>
              {['Current threat summary', 'Piracy risk analysis', 'Shadow fleet vessels', 'Propose new rules'].map(q => (
                <Chip
                  key={q}
                  label={q}
                  onClick={() => sendMessage(q)}
                  clickable
                  variant="outlined"
                  color="primary"
                  size="small"
                  sx={{ fontSize: '0.72rem' }}
                />
              ))}
            </Box>
          </Box>
        ) : (
          <>
            {c3Messages.map(msg => <MessageBubble key={msg.id} msg={msg} />)}
            {streamingState && <StreamingBubble content={streamingState.partialContent} />}
            <div ref={messagesEndRef} />
          </>
        )}
      </Box>

      <Divider sx={{ my: 1.5 }} />

      {/* Quick prompts */}
      <Box sx={{ display: 'flex', gap: 0.75, mb: 1.5, flexWrap: 'wrap' }}>
        {['Current threat summary', 'Analyse shadow fleet', 'Piracy indicators', 'Propose rules'].map(q => (
          <Chip
            key={q}
            label={q}
            onClick={() => sendMessage(q)}
            clickable={!isLoading}
            disabled={isLoading}
            variant="outlined"
            size="small"
            sx={{ fontSize: '0.68rem' }}
          />
        ))}
      </Box>

      {/* Input */}
      <Box sx={{ display: 'flex', gap: 1.5 }}>
        <TextField
          fullWidth
          size="small"
          placeholder={isLoading ? 'C3 Assistant is responding…' : 'Ask C3 Assistant about current threats, patterns, or request analysis...'}
          value={input}
          disabled={isLoading}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), sendMessage())}
          multiline
          maxRows={3}
          sx={{
            '& .MuiOutlinedInput-root': {
              background: 'rgba(41,182,246,0.04)',
            },
          }}
        />
        <Tooltip title="Send (Enter)">
          <span>
            <IconButton
              onClick={() => sendMessage()}
              disabled={!input.trim() || isLoading}
              color="primary"
              sx={{ border: '1px solid', borderColor: 'primary.main', borderRadius: 2 }}
            >
              <SendIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      </Box>

      <Typography variant="caption" color="text.secondary" sx={{ mt: 0.75, textAlign: 'center', opacity: 0.6 }}>
        C3 Assistant · Powered by maritime intelligence AI · Recommendations require analyst approval
      </Typography>
    </Box>
  );
}
