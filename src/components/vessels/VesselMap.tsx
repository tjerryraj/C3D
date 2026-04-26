import { useState } from 'react';
import { Box, Card, CardContent, Typography, Chip, Paper, Divider, IconButton, Tooltip } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import type { Vessel, ThreatLevel } from '../../types';
import { useApp } from '../../context/AppContext';
import { format } from 'date-fns';

const THREAT_COLORS: Record<ThreatLevel, string> = {
  none: '#78909C',
  low: '#66BB6A',
  medium: '#FFA726',
  high: '#EF5350',
  critical: '#B71C1C',
};

// Map viewport: lat 20°S to 35°N, lon 10°W to 120°E — covering Red Sea, Gulf of Aden, Indian Ocean, SE Asia, W Africa
const MAP_LAT_MIN = -20;
const MAP_LAT_MAX = 35;
const MAP_LON_MIN = -10;
const MAP_LON_MAX = 125;

function latToY(lat: number, h: number) {
  return h - ((lat - MAP_LAT_MIN) / (MAP_LAT_MAX - MAP_LAT_MIN)) * h;
}
function lonToX(lon: number, w: number) {
  return ((lon - MAP_LON_MIN) / (MAP_LON_MAX - MAP_LON_MIN)) * w;
}

const HIGH_RISK_ZONES = [
  { name: 'Gulf of Aden', lat: 12, lon: 48, w: 8, h: 4, color: '#EF5350' },
  { name: 'Red Sea', lat: 18, lon: 39, w: 4, h: 14, color: '#EF5350' },
  { name: 'Gulf of Guinea', lat: 2, lon: 2, w: 10, h: 8, color: '#FFA726' },
  { name: 'Malacca Strait', lat: 2, lon: 99, w: 6, h: 4, color: '#FFA726' },
];

const SHIPPING_LANES = [
  // Red Sea to Gulf of Aden
  [{ lat: 27, lon: 33 }, { lat: 12, lon: 45 }, { lat: 11, lon: 51 }, { lat: 10, lon: 58 }],
  // Indian Ocean crossing
  [{ lat: 10, lon: 58 }, { lat: 5, lon: 80 }, { lat: 1.3, lon: 104 }],
  // Gulf of Guinea coast
  [{ lat: 4, lon: -5 }, { lat: 4, lon: 8 }],
];

interface VesselMarkerProps {
  vessel: Vessel;
  x: number;
  y: number;
  onClick: () => void;
  selected: boolean;
}

function VesselMarker({ vessel, x, y, onClick, selected }: VesselMarkerProps) {
  const color = THREAT_COLORS[vessel.threatLevel];
  const isCritical = vessel.threatLevel === 'critical';

  return (
    <g transform={`translate(${x},${y})`} onClick={onClick} style={{ cursor: 'pointer' }}>
      {isCritical && (
        <circle r="18" fill={color} opacity="0.2">
          <animate attributeName="r" values="14;20;14" dur="2s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.3;0.05;0.3" dur="2s" repeatCount="indefinite" />
        </circle>
      )}
      {selected && <circle r="16" fill="none" stroke={color} strokeWidth="2" opacity="0.6" />}
      <polygon
        points={`0,-8 -5,6 0,3 5,6`}
        fill={color}
        stroke={selected ? '#fff' : color}
        strokeWidth={selected ? 1.5 : 0.5}
        transform={`rotate(${vessel.course})`}
        opacity={vessel.aisStatus === 'dark' ? 0.4 : 1}
      />
      {vessel.aisStatus === 'dark' && (
        <text y="16" textAnchor="middle" fontSize="8" fill="#EF5350" fontWeight="bold">●</text>
      )}
      {vessel.aisStatus === 'spoofed' && (
        <text y="16" textAnchor="middle" fontSize="8" fill="#FFA726" fontWeight="bold">!</text>
      )}
      <text y="-12" textAnchor="middle" fontSize="7" fill={color} fontWeight="600"
        style={{ pointerEvents: 'none', userSelect: 'none' }}>
        {vessel.name.split(' ').slice(-1)[0]}
      </text>
    </g>
  );
}

function VesselDetail({ vessel, onClose }: { vessel: Vessel; onClose: () => void }) {
  const color = THREAT_COLORS[vessel.threatLevel];
  return (
    <Paper sx={{
      position: 'absolute', top: 12, right: 12, width: 280,
      zIndex: 10, border: `1px solid ${color}44`,
    }}>
      <Box sx={{ p: 1.5 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
          <Box>
            <Typography variant="subtitle2" fontWeight={700}>{vessel.name}</Typography>
            <Typography variant="caption" color="text.secondary">{vessel.mmsi} · {vessel.imo}</Typography>
          </Box>
          <IconButton size="small" onClick={onClose}><CloseIcon fontSize="small" /></IconButton>
        </Box>

        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 1.5 }}>
          <Chip label={vessel.threatLevel.toUpperCase()} size="small"
            sx={{ fontSize: '0.62rem', fontWeight: 700, color, background: `${color}22`, border: `1px solid ${color}44` }} />
          <Chip label={vessel.aisStatus.toUpperCase()} size="small"
            sx={{ fontSize: '0.62rem', color: vessel.aisStatus === 'active' ? '#66BB6A' : '#EF5350' }} />
          {vessel.sankctioned && <Chip label="SANCTIONED" size="small" color="error" sx={{ fontSize: '0.62rem' }} />}
        </Box>

        <Divider sx={{ mb: 1, opacity: 0.3 }} />

        {[
          ['Flag', vessel.flag], ['Type', vessel.type],
          ['Speed', `${vessel.speed} kn`], ['Course', `${vessel.course}°`],
          ['Origin', vessel.origin], ['Destination', vessel.destination],
          ['Cargo', vessel.cargo], ['Draught', `${vessel.draught}m`],
          ['Owner', vessel.owner], ['Crew', `${vessel.crewCount} (${vessel.crewNationalities.join(', ')})`],
        ].map(([label, value]) => (
          <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.3 }}>
            <Typography variant="caption" color="text.secondary">{label}</Typography>
            <Typography variant="caption" fontWeight={500} sx={{ maxWidth: 160, textAlign: 'right' }}>{value}</Typography>
          </Box>
        ))}

        {vessel.activeAnomalies.length > 0 && (
          <>
            <Divider sx={{ my: 1, opacity: 0.3 }} />
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>Active Anomalies</Typography>
            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
              {vessel.activeAnomalies.map(a => (
                <Chip key={a} label={a.replace('rule_', '').replace(/_/g, ' ')} size="small"
                  sx={{ fontSize: '0.58rem', background: 'rgba(255,167,38,0.15)', color: '#FFA726' }} />
              ))}
            </Box>
          </>
        )}

        {vessel.notes && (
          <>
            <Divider sx={{ my: 1, opacity: 0.3 }} />
            <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>
              {vessel.notes}
            </Typography>
          </>
        )}

        <Divider sx={{ my: 1, opacity: 0.3 }} />
        <Typography variant="caption" color="text.secondary">
          Score: <strong style={{ color }}>{vessel.threatScore}</strong> pts ·
          Last seen: {format(new Date(vessel.lastSeen), 'HH:mm')}
        </Typography>
      </Box>
    </Paper>
  );
}

export default function VesselMap() {
  const { state } = useApp();
  const { vessels } = state;
  const [selected, setSelected] = useState<string | null>(null);
  const selectedVessel = vessels.find(v => v.id === selected);

  const W = 900;
  const H = 480;

  return (
    <Card sx={{ position: 'relative', overflow: 'hidden' }}>
      <CardContent sx={{ p: 0 }}>
        <Box sx={{ position: 'relative', background: 'linear-gradient(180deg, #071829 0%, #0A2840 100%)' }}>
          {/* Legend */}
          <Box sx={{ position: 'absolute', top: 12, left: 12, zIndex: 5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {(['critical', 'high', 'medium', 'low', 'none'] as ThreatLevel[]).map(level => (
              <Box key={level} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Box sx={{ width: 8, height: 8, borderRadius: '50%', background: THREAT_COLORS[level] }} />
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.65rem' }}>
                  {level}
                </Typography>
              </Box>
            ))}
          </Box>

          <Box sx={{ position: 'relative' }}>
            <svg
              viewBox={`0 0 ${W} ${H}`}
              style={{ width: '100%', height: 'auto', display: 'block' }}
            >
              {/* Ocean background */}
              <rect width={W} height={H} fill="#071829" />

              {/* Grid lines */}
              {[-10, 0, 10, 20, 30].map(lat => (
                <line key={`lat${lat}`}
                  x1={0} y1={latToY(lat, H)} x2={W} y2={latToY(lat, H)}
                  stroke="rgba(41,182,246,0.06)" strokeWidth="0.5" />
              ))}
              {[0, 20, 40, 60, 80, 100, 120].map(lon => (
                <line key={`lon${lon}`}
                  x1={lonToX(lon, W)} y1={0} x2={lonToX(lon, W)} y2={H}
                  stroke="rgba(41,182,246,0.06)" strokeWidth="0.5" />
              ))}

              {/* Simplified landmasses */}
              {/* Arabian Peninsula */}
              <polygon
                points={`${lonToX(37, W)},${latToY(30, H)} ${lonToX(55, W)},${latToY(30, H)} ${lonToX(60, W)},${latToY(22, H)} ${lonToX(55, W)},${latToY(12, H)} ${lonToX(45, W)},${latToY(10, H)} ${lonToX(40, W)},${latToY(14, H)} ${lonToX(37, W)},${latToY(20, H)}`}
                fill="#1A3A2A" stroke="rgba(41,182,246,0.2)" strokeWidth="0.5"
              />
              {/* East Africa */}
              <polygon
                points={`${lonToX(22, W)},${latToY(15, H)} ${lonToX(42, W)},${latToY(15, H)} ${lonToX(42, W)},${latToY(5, H)} ${lonToX(35, W)},${latToY(-5, H)} ${lonToX(30, W)},${latToY(-18, H)} ${lonToX(22, W)},${latToY(-18, H)}`}
                fill="#1A3A2A" stroke="rgba(41,182,246,0.2)" strokeWidth="0.5"
              />
              {/* West Africa */}
              <polygon
                points={`${lonToX(-5, W)},${latToY(15, H)} ${lonToX(10, W)},${latToY(15, H)} ${lonToX(15, W)},${latToY(5, H)} ${lonToX(10, W)},${latToY(-5, H)} ${lonToX(-5, W)},${latToY(-5, H)}`}
                fill="#1A3A2A" stroke="rgba(41,182,246,0.2)" strokeWidth="0.5"
              />
              {/* Indian subcontinent */}
              <polygon
                points={`${lonToX(68, W)},${latToY(28, H)} ${lonToX(80, W)},${latToY(28, H)} ${lonToX(80, W)},${latToY(20, H)} ${lonToX(79, W)},${latToY(8, H)} ${lonToX(76, W)},${latToY(8, H)} ${lonToX(68, W)},${latToY(24, H)}`}
                fill="#1A3A2A" stroke="rgba(41,182,246,0.2)" strokeWidth="0.5"
              />
              {/* SE Asia */}
              <polygon
                points={`${lonToX(98, W)},${latToY(20, H)} ${lonToX(110, W)},${latToY(20, H)} ${lonToX(115, W)},${latToY(5, H)} ${lonToX(105, W)},${latToY(1, H)} ${lonToX(98, W)},${latToY(8, H)}`}
                fill="#1A3A2A" stroke="rgba(41,182,246,0.2)" strokeWidth="0.5"
              />

              {/* Shipping lanes */}
              {SHIPPING_LANES.map((lane, i) => (
                <polyline key={i}
                  points={lane.map(p => `${lonToX(p.lon, W)},${latToY(p.lat, H)}`).join(' ')}
                  fill="none" stroke="rgba(41,182,246,0.2)" strokeWidth="1.5"
                  strokeDasharray="6,4"
                />
              ))}

              {/* High-risk zones */}
              {HIGH_RISK_ZONES.map(zone => {
                const x = lonToX(zone.lon, W);
                const y = latToY(zone.lat + zone.h, H);
                const w = lonToX(zone.lon + zone.w, W) - x;
                const h = latToY(zone.lat, H) - y;
                return (
                  <g key={zone.name}>
                    <rect x={x} y={y} width={w} height={h}
                      fill={zone.color} opacity="0.08"
                      stroke={zone.color} strokeWidth="0.5" strokeOpacity="0.3"
                      strokeDasharray="4,3"
                    />
                    <text x={x + 4} y={y + 12} fontSize="8" fill={zone.color} opacity="0.6" fontWeight="600">
                      {zone.name}
                    </text>
                  </g>
                );
              })}

              {/* Vessel markers */}
              {vessels.map(vessel => (
                <VesselMarker
                  key={vessel.id}
                  vessel={vessel}
                  x={lonToX(vessel.position.lon, W)}
                  y={latToY(vessel.position.lat, H)}
                  onClick={() => setSelected(selected === vessel.id ? null : vessel.id)}
                  selected={selected === vessel.id}
                />
              ))}

              {/* Compass */}
              <text x={W - 24} y={H - 12} fontSize="10" fill="rgba(41,182,246,0.5)" textAnchor="middle">N↑</text>
            </svg>

            {/* Vessel detail popup */}
            {selectedVessel && (
              <VesselDetail vessel={selectedVessel} onClose={() => setSelected(null)} />
            )}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
}
