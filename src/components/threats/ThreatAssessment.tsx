import { useState } from 'react';
import {
  Box, Typography, Grid, Card, CardContent, Chip, LinearProgress,
  Table, TableBody, TableCell, TableHead, TableRow, Divider,
  Accordion, AccordionSummary, AccordionDetails, Slider, Avatar,
  Tooltip, Switch,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import ShieldIcon from '@mui/icons-material/Shield';
import { useApp } from '../../context/AppContext';
import type { ThreatLevel, ThreatScenario, Vessel } from '../../types';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip as RTooltip } from 'recharts';

const THREAT_COLORS: Record<ThreatLevel, string> = {
  none: '#78909C', low: '#66BB6A', medium: '#FFA726', high: '#EF5350', critical: '#B71C1C',
};

function getThreatLevel(score: number, scenario: ThreatScenario): ThreatLevel {
  if (score >= scenario.thresholds.critical) return 'critical';
  if (score >= scenario.thresholds.high) return 'high';
  if (score >= scenario.thresholds.medium) return 'medium';
  if (score >= scenario.thresholds.low) return 'low';
  return 'none';
}

function ScenarioCard({ scenario, vessels }: { scenario: ThreatScenario; vessels: Vessel[] }) {
  const { dispatch, state } = useApp();
  const hitVessels = vessels.filter(v => (v.triggeredScenarios[scenario.id] ?? 0) >= scenario.thresholds.low);
  const criticalHits = hitVessels.filter(v => getThreatLevel(v.triggeredScenarios[scenario.id] ?? 0, scenario) === 'critical');

  return (
    <Card sx={{
      border: `1px solid ${scenario.color}33`,
      background: `linear-gradient(135deg, ${scenario.color}08 0%, transparent 60%)`,
      opacity: scenario.enabled ? 1 : 0.6,
    }}>
      <CardContent sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
          <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
            <Typography variant="h5" sx={{ lineHeight: 1 }}>{scenario.icon}</Typography>
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="subtitle2" fontWeight={700}>{scenario.name}</Typography>
                {scenario.isNew && (
                  <Chip label="NEW" size="small" color="success" sx={{ fontSize: '0.6rem', height: 16, fontWeight: 700 }} />
                )}
                {scenario.recommendedBy === 'c3' && (
                  <Tooltip title="Recommended by C3 Assistant">
                    <AutoAwesomeIcon sx={{ fontSize: 13, color: '#29B6F6' }} />
                  </Tooltip>
                )}
              </Box>
              <Typography variant="caption" color="text.secondary">{scenario.description}</Typography>
            </Box>
          </Box>
          <Switch
            checked={scenario.enabled}
            onChange={e => dispatch({ type: 'UPDATE_THREAT_SCENARIO', payload: { id: scenario.id, updates: { enabled: e.target.checked } } })}
            size="small"
          />
        </Box>

        {/* Threshold indicators */}
        <Box sx={{ display: 'flex', gap: 0.5, mb: 1.5, flexWrap: 'wrap' }}>
          {(['low', 'medium', 'high', 'critical'] as ThreatLevel[]).map(level => level !== 'none' && (
            <Chip
              key={level}
              label={`${level}: ≥${scenario.thresholds[level as keyof typeof scenario.thresholds]}`}
              size="small"
              sx={{
                fontSize: '0.6rem', height: 18,
                background: `${THREAT_COLORS[level]}15`,
                color: THREAT_COLORS[level],
                border: `1px solid ${THREAT_COLORS[level]}33`,
              }}
            />
          ))}
        </Box>

        {/* Hit vessels */}
        {hitVessels.length > 0 ? (
          <Box>
            <Divider sx={{ mb: 1, opacity: 0.3 }} />
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, mb: 0.5, display: 'block' }}>
              {hitVessels.length} vessel{hitVessels.length > 1 ? 's' : ''} flagged
              {criticalHits.length > 0 && ` · ${criticalHits.length} CRITICAL`}
            </Typography>
            {hitVessels.slice(0, 3).map(v => {
              const score = v.triggeredScenarios[scenario.id] ?? 0;
              const level = getThreatLevel(score, scenario);
              return (
                <Box key={v.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                  <Typography variant="caption" sx={{ flex: 1, fontWeight: 500 }}>{v.name}</Typography>
                  <LinearProgress
                    variant="determinate"
                    value={Math.min((score / 150) * 100, 100)}
                    sx={{
                      width: 60, height: 4, borderRadius: 2,
                      '& .MuiLinearProgress-bar': { background: THREAT_COLORS[level] },
                      background: 'rgba(255,255,255,0.08)',
                    }}
                  />
                  <Typography variant="caption" sx={{ color: THREAT_COLORS[level], fontWeight: 700, minWidth: 30, textAlign: 'right' }}>
                    {score}
                  </Typography>
                </Box>
              );
            })}
          </Box>
        ) : (
          <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>
            No vessels currently flagged for this scenario.
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}

function VesselThreatBreakdown({ vessel }: { vessel: Vessel }) {
  const { state } = useApp();
  const { anomalyRules, threatScenarios } = state;

  const radarData = threatScenarios.filter(s => s.enabled).map(s => ({
    scenario: s.name.split(' ')[0],
    score: vessel.triggeredScenarios[s.id] ?? 0,
    fullMark: 150,
  }));

  const color = THREAT_COLORS[vessel.threatLevel];

  return (
    <Card sx={{ border: `1px solid ${color}33` }}>
      <CardContent sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Box>
            <Typography variant="subtitle2" fontWeight={700}>{vessel.name}</Typography>
            <Typography variant="caption" color="text.secondary">{vessel.flag} · {vessel.type}</Typography>
          </Box>
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="h6" sx={{ color, fontWeight: 700 }}>{vessel.threatScore}</Typography>
            <Chip
              label={vessel.threatLevel.toUpperCase()}
              size="small"
              sx={{ fontSize: '0.62rem', fontWeight: 700, background: `${color}22`, color, border: `1px solid ${color}44` }}
            />
          </Box>
        </Box>

        <ResponsiveContainer width="100%" height={150}>
          <RadarChart data={radarData}>
            <PolarGrid stroke="rgba(255,255,255,0.1)" />
            <PolarAngleAxis dataKey="scenario" tick={{ fontSize: 9, fill: 'rgba(255,255,255,0.5)' }} />
            <Radar dataKey="score" stroke={color} fill={color} fillOpacity={0.2} />
            <RTooltip contentStyle={{ background: '#0D2235', border: '1px solid rgba(41,182,246,0.2)', borderRadius: 8, fontSize: 11 }} />
          </RadarChart>
        </ResponsiveContainer>

        {vessel.activeAnomalies.length > 0 && (
          <>
            <Divider sx={{ my: 1, opacity: 0.3 }} />
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
              Contributing Anomalies
            </Typography>
            {vessel.activeAnomalies.map(ruleId => {
              const rule = anomalyRules.find(r => r.id === ruleId);
              return rule ? (
                <Box key={ruleId} sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.3 }}>
                  <Typography variant="caption">{rule.name}</Typography>
                  <Chip label={`w: ${rule.weight}`} size="small"
                    sx={{ fontSize: '0.58rem', height: 16, background: 'rgba(255,167,38,0.15)', color: '#FFA726' }} />
                </Box>
              ) : null;
            })}
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ── Scenario Rule Weights Accordion (editable multipliers) ───────────────────
function ScenarioWeightsAccordion({ scenario }: { scenario: ThreatScenario }) {
  const { state, dispatch } = useApp();

  const updateMultiplier = (ruleId: string, value: number) => {
    dispatch({
      type: 'UPDATE_THREAT_SCENARIO',
      payload: {
        id: scenario.id,
        updates: {
          ruleWeights: { ...scenario.ruleWeights, [ruleId]: Math.round(value * 10) / 10 },
          lastModified: new Date().toISOString(),
        },
      },
    });
  };

  const entries = Object.entries(scenario.ruleWeights);

  return (
    <Accordion sx={{ mb: 1, border: `1px solid ${scenario.color}22` }}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Typography>{scenario.icon}</Typography>
          <Typography variant="subtitle2" fontWeight={700}>{scenario.name}</Typography>
          <Chip
            label={`${entries.length} rule${entries.length !== 1 ? 's' : ''}`}
            size="small"
            sx={{ fontSize: '0.62rem' }}
          />
        </Box>
      </AccordionSummary>
      <AccordionDetails sx={{ p: 0 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ pl: 2 }}>Rule</TableCell>
              <TableCell>Category</TableCell>
              <TableCell>Base&nbsp;Wt</TableCell>
              <TableCell sx={{ minWidth: 240 }}>Scenario Multiplier</TableCell>
              <TableCell>Effective&nbsp;Wt</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {entries.map(([ruleId, multiplier]) => {
              const rule = state.anomalyRules.find(r => r.id === ruleId);
              if (!rule) return null;
              const effective = Math.round(rule.weight * multiplier);
              const effectiveColor = effective >= 100 ? '#EF5350' : effective >= 70 ? '#FFA726' : '#66BB6A';
              return (
                <TableRow
                  key={ruleId}
                  sx={{ '&:hover': { background: 'rgba(255,255,255,0.025)' } }}
                >
                  <TableCell sx={{ pl: 2 }}>
                    <Typography variant="caption" fontWeight={500}>{rule.name}</Typography>
                  </TableCell>

                  <TableCell>
                    <Chip label={rule.category} size="small" sx={{ fontSize: '0.6rem', height: 16 }} />
                  </TableCell>

                  <TableCell>
                    <Typography variant="caption" color="text.secondary">{rule.weight}</Typography>
                  </TableCell>

                  {/* ── Editable multiplier ──────────────────────────── */}
                  <TableCell sx={{ pr: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Slider
                        value={multiplier}
                        min={0.5}
                        max={3.0}
                        step={0.1}
                        onChange={(_, v) => updateMultiplier(ruleId, v as number)}
                        size="small"
                        valueLabelDisplay="auto"
                        valueLabelFormat={v => `×${(v as number).toFixed(1)}`}
                        sx={{
                          flex: 1,
                          color: scenario.color,
                          '& .MuiSlider-thumb': { width: 10, height: 10 },
                          '& .MuiSlider-track': { height: 3 },
                          '& .MuiSlider-rail': { height: 3, opacity: 0.2 },
                          py: 0.5,
                        }}
                      />
                      <Typography
                        variant="caption"
                        sx={{ color: scenario.color, fontWeight: 700, minWidth: 34, textAlign: 'right' }}
                      >
                        ×{multiplier.toFixed(1)}
                      </Typography>
                    </Box>
                  </TableCell>

                  <TableCell>
                    <Typography variant="caption" fontWeight={700} sx={{ color: effectiveColor }}>
                      {effective}
                    </Typography>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </AccordionDetails>
    </Accordion>
  );
}

export default function ThreatAssessment() {
  const { state } = useApp();
  const { vessels, threatScenarios } = state;

  const flaggedVessels = vessels.filter(v => v.threatLevel !== 'none').sort((a, b) => b.threatScore - a.threatScore);

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" fontWeight={700} gutterBottom>Threat Assessment</Typography>
        <Typography variant="body2" color="text.secondary">
          Weighted multi-scenario threat assessment. Each scenario applies rule weights to compute vessel-level threat scores.
        </Typography>
      </Box>

      <Grid container spacing={2}>
        {/* Scenario cards */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
            <ShieldIcon fontSize="small" color="primary" /> Threat Scenarios
          </Typography>
          <Grid container spacing={2}>
            {threatScenarios.map(scenario => (
              <Grid item xs={12} sm={6} lg={4} key={scenario.id}>
                <ScenarioCard scenario={scenario} vessels={vessels} />
              </Grid>
            ))}
          </Grid>
        </Grid>

        {/* Vessel breakdown */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
            Vessel Threat Breakdown
          </Typography>
          {flaggedVessels.length === 0 ? (
            <Card>
              <CardContent sx={{ py: 4, textAlign: 'center' }}>
                <Typography color="text.secondary">No vessels currently flagged above NONE threat level.</Typography>
              </CardContent>
            </Card>
          ) : (
            <Grid container spacing={2}>
              {flaggedVessels.map(vessel => (
                <Grid item xs={12} sm={6} lg={4} key={vessel.id}>
                  <VesselThreatBreakdown vessel={vessel} />
                </Grid>
              ))}
            </Grid>
          )}
        </Grid>

        {/* Scenario Rule Weights — editable multipliers */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
            Scenario Rule Weights
          </Typography>
          {threatScenarios.map(scenario => (
            <ScenarioWeightsAccordion key={scenario.id} scenario={scenario} />
          ))}
        </Grid>
      </Grid>
    </Box>
  );
}
