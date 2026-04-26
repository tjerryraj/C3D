import { useState } from 'react';
import {
  Box, Typography, Grid, Card, CardContent, Chip, Switch, Slider,
  FormControlLabel, Divider, Table, TableBody, TableCell, TableHead,
  TableRow, TextField, InputAdornment, Avatar, Tooltip,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import NewReleasesIcon from '@mui/icons-material/NewReleases';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { useApp } from '../../context/AppContext';
import type { AnomalyRule } from '../../types';

const CATEGORY_COLORS: Record<string, string> = {
  movement: '#29B6F6',
  identity: '#CE93D8',
  operational: '#FFA726',
  cargo: '#66BB6A',
  crew: '#FF8A65',
  association: '#EF5350',
};

function RuleCard({ rule }: { rule: AnomalyRule }) {
  const { dispatch } = useApp();

  return (
    <Card sx={{
      border: rule.isNew ? '1px solid rgba(102,187,106,0.4)' : undefined,
      background: rule.isNew ? 'rgba(102,187,106,0.04)' : undefined,
    }}>
      <CardContent sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
          <Box sx={{ flex: 1, mr: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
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
            <Box sx={{ display: 'flex', gap: 0.5, mb: 1 }}>
              <Chip
                label={rule.category}
                size="small"
                sx={{
                  fontSize: '0.62rem', height: 18, fontWeight: 600,
                  background: `${CATEGORY_COLORS[rule.category]}22`,
                  color: CATEGORY_COLORS[rule.category],
                }}
              />
              {rule.triggeredVessels.length > 0 && (
                <Chip
                  label={`${rule.triggeredVessels.length} vessels`}
                  size="small"
                  color="warning"
                  sx={{ fontSize: '0.62rem', height: 18 }}
                />
              )}
            </Box>
            <Typography variant="caption" color="text.secondary">{rule.description}</Typography>
          </Box>
          <Switch
            checked={rule.enabled}
            onChange={e => dispatch({ type: 'UPDATE_ANOMALY_RULE', payload: { id: rule.id, updates: { enabled: e.target.checked } } })}
            size="small"
            color="primary"
          />
        </Box>

        <Divider sx={{ my: 1, opacity: 0.3 }} />

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Typography variant="caption" color="text.secondary" sx={{ minWidth: 50 }}>
            Weight: <strong style={{ color: '#FFA726' }}>{rule.weight}</strong>
          </Typography>
          <Box sx={{ flex: 1 }}>
            <Slider
              value={rule.weight}
              min={10}
              max={100}
              step={5}
              onChange={(_, v) => dispatch({ type: 'UPDATE_ANOMALY_RULE', payload: { id: rule.id, updates: { weight: v as number } } })}
              disabled={!rule.enabled}
              size="small"
              sx={{
                color: rule.weight >= 80 ? '#EF5350' : rule.weight >= 60 ? '#FFA726' : '#29B6F6',
                '& .MuiSlider-thumb': { width: 12, height: 12 },
              }}
            />
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ minWidth: 80, textAlign: 'right' }}>
            {rule.totalTriggers} total triggers
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
}

export default function AnomalyManager() {
  const { state } = useApp();
  const { anomalyRules, anomalyEvents } = state;
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState<string | null>(null);

  const filtered = anomalyRules.filter(r => {
    const matchSearch = r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.description.toLowerCase().includes(search.toLowerCase());
    const matchCategory = !filterCategory || r.category === filterCategory;
    return matchSearch && matchCategory;
  });

  const categories = [...new Set(anomalyRules.map(r => r.category))];
  const enabledCount = anomalyRules.filter(r => r.enabled).length;
  const recentEvents = anomalyEvents.slice(0, 15);

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" fontWeight={700} gutterBottom>Anomaly Detection Rules</Typography>
        <Typography variant="body2" color="text.secondary">
          Configure the rule engine that powers threat assessment. Each rule has a weight (10–100) that contributes to scenario scoring.
        </Typography>
      </Box>

      {/* Summary */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          { label: 'Total Rules', value: anomalyRules.length, color: '#29B6F6' },
          { label: 'Active Rules', value: enabledCount, color: '#66BB6A' },
          { label: 'Disabled', value: anomalyRules.length - enabledCount, color: '#78909C' },
          { label: 'Events Today', value: anomalyEvents.length, color: '#FFA726' },
          { label: 'C3-Recommended', value: anomalyRules.filter(r => r.recommendedBy === 'c3').length, color: '#CE93D8' },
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
        {/* Rules panel */}
        <Grid item xs={12} lg={8}>
          <Box sx={{ display: 'flex', gap: 1.5, mb: 2, flexWrap: 'wrap' }}>
            <TextField
              size="small"
              placeholder="Search rules..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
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
                    color: CATEGORY_COLORS[cat],
                    borderColor: CATEGORY_COLORS[cat],
                    background: filterCategory === cat ? `${CATEGORY_COLORS[cat]}22` : undefined,
                  }}
                />
              ))}
            </Box>
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {filtered.map(rule => <RuleCard key={rule.id} rule={rule} />)}
          </Box>
        </Grid>

        {/* Event log */}
        <Grid item xs={12} lg={4}>
          <Card sx={{ position: 'sticky', top: 80 }}>
            <CardContent sx={{ p: 2 }}>
              <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                Anomaly Event Log
              </Typography>
              {recentEvents.length === 0 ? (
                <Box sx={{ py: 4, textAlign: 'center' }}>
                  <NewReleasesIcon sx={{ fontSize: 40, color: 'text.secondary', opacity: 0.3 }} />
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    No events yet. Start demo mode to simulate.
                  </Typography>
                </Box>
              ) : (
                <Box sx={{ maxHeight: 500, overflow: 'auto' }}>
                  {recentEvents.map((event, idx) => (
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
                        <Typography variant="caption" fontWeight={600} display="block">{event.ruleName}</Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem', lineHeight: 1.4 }}>
                          {event.details.substring(0, 100)}…
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
