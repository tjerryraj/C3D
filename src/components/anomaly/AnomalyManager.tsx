import { useState } from 'react';
import {
  Box, Typography, Grid, Card, CardContent, Chip, Switch, Slider,
  Divider, TextField, InputAdornment, Tooltip, Button,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import NewReleasesIcon from '@mui/icons-material/NewReleases';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import TuneIcon from '@mui/icons-material/Tune';
import { useApp } from '../../context/AppContext';
import type { AnomalyRule, C3Message, RuleParameter } from '../../types';
import ManageSearchIcon from '@mui/icons-material/ManageSearch';

// ── Category colour palette ──────────────────────────────────────────────────
const CATEGORY_COLORS: Record<string, string> = {
  movement:       '#29B6F6',
  identity:       '#CE93D8',
  operational:    '#FFA726',
  cargo:          '#66BB6A',
  crew:           '#FF8A65',
  association:    '#EF5350',
  infrastructure: '#26C6DA',
};

// ── Individual rule card ─────────────────────────────────────────────────────
function RuleCard({ rule }: { rule: AnomalyRule }) {
  const { dispatch } = useApp();
  const catColor = CATEGORY_COLORS[rule.category] ?? '#78909C';

  const updateParam = (key: string, value: number) => {
    const updated = (rule.parameters ?? []).map(p => p.key === key ? { ...p, value } : p);
    dispatch({ type: 'UPDATE_ANOMALY_RULE', payload: { id: rule.id, updates: { parameters: updated } } });
  };

  return (
    <Card sx={{
      border: rule.isNew ? '1px solid rgba(102,187,106,0.4)' : '1px solid transparent',
      background: rule.isNew ? 'rgba(102,187,106,0.03)' : undefined,
    }}>
      <CardContent sx={{ p: 2 }}>

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
          <Box sx={{ flex: 1, mr: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 0.5 }}>
              <Typography variant="subtitle2" fontWeight={700}>{rule.name}</Typography>
              {rule.isNew && (
                <Chip label="NEW" size="small" color="success"
                  sx={{ fontSize: '0.6rem', height: 16, fontWeight: 700 }} />
              )}
              {rule.recommendedBy === 'c3' && (
                <Tooltip title="Recommended by C3 Assistant">
                  <AutoAwesomeIcon sx={{ fontSize: 14, color: '#29B6F6' }} />
                </Tooltip>
              )}
            </Box>
            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
              <Chip
                label={rule.category}
                size="small"
                sx={{
                  fontSize: '0.62rem', height: 18, fontWeight: 600,
                  background: `${catColor}22`,
                  color: catColor,
                }}
              />
              {rule.triggeredVessels.length > 0 && (
                <Chip
                  label={`${rule.triggeredVessels.length} vessel${rule.triggeredVessels.length > 1 ? 's' : ''}`}
                  size="small"
                  color="warning"
                  sx={{ fontSize: '0.62rem', height: 18 }}
                />
              )}
            </Box>
          </Box>
          <Switch
            checked={rule.enabled}
            onChange={e => dispatch({
              type: 'UPDATE_ANOMALY_RULE',
              payload: { id: rule.id, updates: { enabled: e.target.checked } },
            })}
            size="small"
            color="primary"
          />
        </Box>

        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.25, lineHeight: 1.55 }}>
          {rule.description}
        </Typography>

        {/* ── Parameters ──────────────────────────────────────────────────── */}
        {rule.parameters && rule.parameters.length > 0 ? (
          <>
            <Divider sx={{ my: 1, opacity: 0.25 }} />

            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.25 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
                <TuneIcon sx={{ fontSize: 11, color: 'text.secondary' }} />
                <Typography variant="caption" color="text.secondary"
                  sx={{ fontWeight: 700, letterSpacing: 0.8, fontSize: '0.6rem' }}>
                  PARAMETERS
                </Typography>
              </Box>
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.65rem' }}>
                {rule.totalTriggers} trigger{rule.totalTriggers !== 1 ? 's' : ''}
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.75 }}>
              {rule.parameters.map(param => (
                <Box key={param.key}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 0.2 }}>
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.72rem' }}>
                      {param.label}
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.35 }}>
                      <Typography variant="caption" sx={{
                        fontWeight: 700,
                        color: rule.enabled ? '#FFA726' : 'text.disabled',
                        fontSize: '0.82rem',
                      }}>
                        {param.value}
                      </Typography>
                      {param.unit && (
                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.65rem' }}>
                          {param.unit}
                        </Typography>
                      )}
                    </Box>
                  </Box>
                  <Slider
                    value={param.value}
                    min={param.min}
                    max={param.max}
                    step={param.step}
                    onChange={(_, v) => updateParam(param.key, v as number)}
                    disabled={!rule.enabled}
                    size="small"
                    valueLabelDisplay="auto"
                    valueLabelFormat={v => param.unit ? `${v} ${param.unit}` : String(v)}
                    sx={{
                      color: rule.enabled ? '#29B6F6' : 'action.disabled',
                      py: 0.5, my: 0,
                      '& .MuiSlider-thumb': { width: 10, height: 10 },
                      '& .MuiSlider-track': { height: 3 },
                      '& .MuiSlider-rail': { height: 3, opacity: 0.2 },
                    }}
                  />
                </Box>
              ))}
            </Box>
          </>
        ) : (
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 0.5 }}>
            <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.65rem' }}>
              {rule.totalTriggers} trigger{rule.totalTriggers !== 1 ? 's' : ''}
            </Typography>
          </Box>
        )}

      </CardContent>
    </Card>
  );
}

// ── C3 Recommendation panel ──────────────────────────────────────────────────
function C3RecommendationPanel() {
  const { state, acceptRecommendation, rejectRecommendation } = useApp();
  const [actedIds, setActedIds] = useState<Set<string>>(new Set());

  const pending = state.c3Messages.filter(m =>
    m.recommendation &&
    ['new_rule', 'modify_rule', 'rule_combination'].includes(m.recommendation.type) &&
    !actedIds.has(m.id)
  );

  const act = (id: string) => setActedIds(prev => new Set([...prev, id]));

  const handleAccept = (msg: C3Message) => { acceptRecommendation(msg.id, msg.recommendation); act(msg.id); };
  const handleReject = (msg: C3Message) => { rejectRecommendation(msg.id); act(msg.id); };

  return (
    <Card sx={{ border: '1px solid rgba(41,182,246,0.18)' }} data-tour-id="anomaly-c3-recs">
      <CardContent sx={{ p: 2 }}>

        {/* Panel header */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: pending.length > 0 ? 2 : 0 }}>
          <Box sx={{
            width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
            background: 'rgba(41,182,246,0.12)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <AutoAwesomeIcon sx={{ fontSize: 14, color: '#29B6F6' }} />
          </Box>
          <Typography variant="subtitle2" fontWeight={700} sx={{ flex: 1 }}>
            C3 Assistant Recommendations
          </Typography>
          {pending.length > 0 && (
            <Chip
              label={pending.length}
              size="small"
              sx={{ background: 'rgba(41,182,246,0.15)', color: '#29B6F6', fontWeight: 700, height: 18, fontSize: '0.7rem' }}
            />
          )}
        </Box>

        {/* Empty state */}
        {pending.length === 0 && (
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.72rem', lineHeight: 1.55 }}>
            No pending recommendations. C3 Assistant will propose new rules or parameter adjustments as threat patterns emerge.
          </Typography>
        )}

        {/* Recommendation cards */}
        {pending.length > 0 && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {pending.map(msg => {
              const rec = msg.recommendation!;
              const isNew = rec.type === 'new_rule';
              const isModify = rec.type === 'modify_rule';
              const details = rec.details as Record<string, unknown>;
              const rawParams = details.parameters;
              const proposedParams: RuleParameter[] = Array.isArray(rawParams) ? (rawParams as RuleParameter[]) : [];

              return (
                <Box key={msg.id} sx={{
                  border: '1px solid',
                  borderColor: isNew ? 'rgba(102,187,106,0.25)' : 'rgba(41,182,246,0.22)',
                  borderRadius: 1.5,
                  p: 1.5,
                  background: isNew ? 'rgba(102,187,106,0.04)' : 'rgba(41,182,246,0.04)',
                }}>

                  {/* Type badge */}
                  <Box sx={{ mb: 0.75 }}>
                    <Chip
                      label={isNew ? 'NEW RULE' : isModify ? 'THRESHOLD CHANGE' : 'RULE UPDATE'}
                      size="small"
                      sx={{
                        fontSize: '0.6rem', height: 16, fontWeight: 700,
                        background: isNew ? 'rgba(102,187,106,0.2)' : 'rgba(41,182,246,0.2)',
                        color: isNew ? '#66BB6A' : '#29B6F6',
                      }}
                    />
                  </Box>

                  {/* Title + rationale */}
                  <Typography variant="caption" fontWeight={700} display="block" sx={{ mb: 0.5, fontSize: '0.78rem' }}>
                    {rec.title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary"
                    sx={{ fontSize: '0.7rem', lineHeight: 1.55, display: 'block', mb: 1 }}>
                    {rec.rationale}
                  </Typography>

                  {/* Proposed parameter changes (modify_rule) */}
                  {isModify && proposedParams.length > 0 && (
                    <Box sx={{
                      background: 'rgba(255,255,255,0.05)',
                      borderRadius: 1,
                      p: 1,
                      mb: 1,
                    }}>
                      <Typography variant="caption" sx={{
                        fontSize: '0.6rem', fontWeight: 700, letterSpacing: 0.8,
                        color: 'text.secondary', display: 'block', mb: 0.75,
                      }}>
                        PROPOSED CHANGES
                      </Typography>
                      {proposedParams.map(p => (
                        <Box key={p.key} sx={{
                          display: 'flex', justifyContent: 'space-between',
                          alignItems: 'center', mb: 0.5,
                        }}>
                          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                            {p.label}
                          </Typography>
                          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.35 }}>
                            <Typography variant="caption" sx={{ color: '#FFA726', fontWeight: 700, fontSize: '0.8rem' }}>
                              {p.value}
                            </Typography>
                            {p.unit && (
                              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.65rem' }}>
                                {p.unit}
                              </Typography>
                            )}
                          </Box>
                        </Box>
                      ))}
                    </Box>
                  )}

                  {/* Category chip (new_rule) */}
                  {isNew && !!details.category && (
                    <Box sx={{ mb: 1 }}>
                      <Chip
                        label={String(details.category)}
                        size="small"
                        sx={{
                          fontSize: '0.62rem', height: 18, fontWeight: 600,
                          background: `${CATEGORY_COLORS[String(details.category)] ?? '#78909C'}22`,
                          color: CATEGORY_COLORS[String(details.category)] ?? '#78909C',
                        }}
                      />
                    </Box>
                  )}

                  {/* Accept / Reject */}
                  <Box sx={{ display: 'flex', gap: 0.75 }}>
                    <Button
                      size="small"
                      variant="contained"
                      startIcon={<CheckIcon sx={{ fontSize: '0.75rem !important' }} />}
                      onClick={() => handleAccept(msg)}
                      sx={{
                        fontSize: '0.65rem', py: 0.4, px: 1.2, minWidth: 0,
                        background: isNew ? '#4CAF50' : '#29B6F6',
                        '&:hover': { background: isNew ? '#388E3C' : '#0288D1' },
                      }}
                    >
                      Accept
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<CloseIcon sx={{ fontSize: '0.75rem !important' }} />}
                      onClick={() => handleReject(msg)}
                      sx={{
                        fontSize: '0.65rem', py: 0.4, px: 1.2, minWidth: 0,
                        borderColor: 'rgba(255,255,255,0.15)',
                        color: 'text.secondary',
                        '&:hover': { borderColor: 'rgba(255,255,255,0.3)', background: 'rgba(255,255,255,0.05)' },
                      }}
                    >
                      Reject
                    </Button>
                  </Box>

                </Box>
              );
            })}
          </Box>
        )}

      </CardContent>
    </Card>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────
export default function AnomalyManager() {
  const { state, investigateAlert, focusInvestigation } = useApp();
  const { anomalyRules, anomalyEvents, c3Messages } = state;
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState<string | null>(null);

  const filtered = anomalyRules.filter(r => {
    const matchSearch =
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.description.toLowerCase().includes(search.toLowerCase());
    const matchCategory = !filterCategory || r.category === filterCategory;
    return matchSearch && matchCategory;
  });

  const categories = [...new Set(anomalyRules.map(r => r.category))];
  const enabledCount = anomalyRules.filter(r => r.enabled).length;
  const recentEvents = anomalyEvents.slice(0, 15);

  // Count pending rule-level recommendations
  const pendingRuleRecs = c3Messages.filter(m =>
    m.recommendation && ['new_rule', 'modify_rule', 'rule_combination'].includes(m.recommendation.type)
  ).length;

  return (
    <Box>
      {/* ── Page header ───────────────────────────────────────────────────── */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" fontWeight={700} gutterBottom>Anomaly Detection Rules</Typography>
        <Typography variant="body2" color="text.secondary">
          Configure the rule engine that powers threat assessment. Each rule exposes tunable parameters — adjust thresholds to match your operational environment and vessel traffic density.
        </Typography>
      </Box>

      {/* ── Summary strip ─────────────────────────────────────────────────── */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          { label: 'Total Rules',                value: anomalyRules.length,                          color: '#29B6F6' },
          { label: 'Active Rules',               value: enabledCount,                                  color: '#66BB6A' },
          { label: 'Disabled',                   value: anomalyRules.length - enabledCount,            color: '#78909C' },
          { label: 'Events Today',               value: anomalyEvents.length,                          color: '#FFA726' },
          { label: 'C3 Assistant Recommendation',value: pendingRuleRecs,                               color: '#29B6F6' },
        ].map(item => (
          <Grid item xs={6} sm={2.4} key={item.label}>
            <Card>
              <CardContent sx={{ p: 1.5, textAlign: 'center' }}>
                <Typography variant="h5" sx={{ color: item.color, fontWeight: 700 }}>{item.value}</Typography>
                <Typography variant="caption" color="text.secondary">{item.label}</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2}>

        {/* ── Rules panel ───────────────────────────────────────────────────── */}
        <Grid item xs={12} lg={8}>
          {/* Search + category filters */}
          <Box sx={{ display: 'flex', gap: 1.5, mb: 2, flexWrap: 'wrap' }}>
            <TextField
              size="small"
              placeholder="Search rules…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              }}
              sx={{ flex: 1, minWidth: 200 }}
            />
            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
              <Chip
                label="All"
                size="small"
                onClick={() => setFilterCategory(null)}
                variant={filterCategory === null ? 'filled' : 'outlined'}
                sx={{ fontWeight: 600, fontSize: '0.7rem' }}
              />
              {categories.map(cat => (
                <Chip
                  key={cat}
                  label={cat}
                  size="small"
                  onClick={() => setFilterCategory(filterCategory === cat ? null : cat)}
                  variant={filterCategory === cat ? 'filled' : 'outlined'}
                  sx={{
                    fontWeight: 600, fontSize: '0.7rem',
                    color: CATEGORY_COLORS[cat] ?? '#78909C',
                    borderColor: CATEGORY_COLORS[cat] ?? '#78909C',
                    background: filterCategory === cat ? `${CATEGORY_COLORS[cat] ?? '#78909C'}22` : undefined,
                  }}
                />
              ))}
            </Box>
          </Box>

          {/* Rule cards */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {filtered.map(rule => <RuleCard key={rule.id} rule={rule} />)}
            {filtered.length === 0 && (
              <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
                No rules match your search.
              </Typography>
            )}
          </Box>
        </Grid>

        {/* ── Right column ──────────────────────────────────────────────────── */}
        <Grid item xs={12} lg={4}>
          <Box sx={{ position: 'sticky', top: 20, display: 'flex', flexDirection: 'column', gap: 2 }}>

            {/* C3 Recommendations panel */}
            <C3RecommendationPanel />

            {/* Anomaly Event Log */}
            <Card>
              <CardContent sx={{ p: 2 }}>
                <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                  Anomaly Event Log
                </Typography>
                {recentEvents.length === 0 ? (
                  <Box sx={{ py: 3, textAlign: 'center' }}>
                    <NewReleasesIcon sx={{ fontSize: 40, color: 'text.secondary', opacity: 0.3 }} />
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                      No events yet. Start demo mode to simulate.
                    </Typography>
                  </Box>
                ) : (
                  <Box sx={{ maxHeight: 380, overflowY: 'auto' }}>
                    {recentEvents.map((event, idx) => {
                      const alreadyInvestigated = !!state.investigatedAlertIds[event.id];
                      return (
                        <Box key={event.id}>
                          {idx > 0 && <Divider sx={{ opacity: 0.2 }} />}
                          <Box sx={{ py: 1 }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.3 }}>
                              <Typography variant="caption" fontWeight={700} sx={{ color: '#FFA726' }}>
                                {event.vesselName}
                              </Typography>
                              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.65rem' }}>
                                {new Date(event.timestamp).toLocaleTimeString()}
                              </Typography>
                            </Box>
                            <Typography variant="caption" fontWeight={600} display="block">
                              {event.ruleName}
                            </Typography>
                            <Typography variant="caption" color="text.secondary"
                              sx={{ fontSize: '0.68rem', lineHeight: 1.4 }}>
                              {event.details.substring(0, 100)}…
                            </Typography>

                            {/* Investigate / View in Chat button */}
                            <Box sx={{ mt: 0.75 }}>
                              {alreadyInvestigated ? (
                                <Tooltip title="Jump to the existing investigation in C3 Assistant chat">
                                  <Button
                                    size="small"
                                    startIcon={<ManageSearchIcon sx={{ fontSize: 12 }} />}
                                    onClick={() => focusInvestigation(event.id)}
                                    sx={{
                                      fontSize: '0.62rem', py: 0.2, px: 0.75, minWidth: 0,
                                      color: '#66BB6A',
                                      border: '1px solid rgba(102,187,106,0.3)',
                                      borderRadius: 1,
                                      background: 'rgba(102,187,106,0.07)',
                                      textTransform: 'none',
                                      '&:hover': { background: 'rgba(102,187,106,0.15)', border: '1px solid rgba(102,187,106,0.5)' },
                                    }}
                                  >
                                    View investigation
                                  </Button>
                                </Tooltip>
                              ) : (
                                <Tooltip title="Ask C3 Assistant to investigate this anomaly">
                                  <Button
                                    size="small"
                                    startIcon={<AutoAwesomeIcon sx={{ fontSize: 12 }} />}
                                    onClick={() => investigateAlert(event.id, 'anomaly')}
                                    sx={{
                                      fontSize: '0.62rem', py: 0.2, px: 0.75, minWidth: 0,
                                      color: '#29B6F6',
                                      border: '1px solid rgba(41,182,246,0.3)',
                                      borderRadius: 1,
                                      background: 'rgba(41,182,246,0.07)',
                                      textTransform: 'none',
                                      '&:hover': { background: 'rgba(41,182,246,0.15)', border: '1px solid rgba(41,182,246,0.5)' },
                                    }}
                                  >
                                    Investigate
                                  </Button>
                                </Tooltip>
                              )}
                            </Box>
                          </Box>
                        </Box>
                      );
                    })}
                  </Box>
                )}
              </CardContent>
            </Card>

          </Box>
        </Grid>

      </Grid>
    </Box>
  );
}
