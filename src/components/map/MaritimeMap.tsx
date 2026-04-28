import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Box, Tooltip } from '@mui/material';
import { useApp } from '../../context/AppContext';
import { cableRoutes, shippingLanes, riskZones, infrastructurePoints } from '../../data/mapData';
import { backgroundVessels } from '../../data/backgroundVessels';
import type { ThreatLevel, Vessel, AnomalyEvent, IncidentEvent, IncidentType } from '../../types';

// ── Threat colours ──────────────────────────────────────────────────────────
const THREAT_COLOR: Record<ThreatLevel, string> = {
  none: '#78909C', low: '#66BB6A', medium: '#FFA726', high: '#EF5350', critical: '#B71C1C',
};

const INCIDENT_COLOR: Record<IncidentType, string> = {
  cable_interference: '#FF6F00',
  piracy: '#D32F2F',
  armed_boarding: '#C62828',
  explosion: '#B71C1C',
  collision: '#FFA726',
  grounding: '#78909C',
};

const INCIDENT_ICON: Record<IncidentType, string> = {
  cable_interference: '⚡',
  piracy: '🏴‍☠️',
  armed_boarding: '⚔️',
  explosion: '💥',
  collision: '💢',
  grounding: '⚓',
};

// ── Layer visibility ─────────────────────────────────────────────────────────
interface LayerVisibility {
  trackedVessels: boolean;
  backgroundVessels: boolean;
  shippingLanes: boolean;
  cableRoutes: boolean;
  riskZones: boolean;
  infrastructure: boolean;
  anomalyEvents: boolean;
}

const LAYER_META: { key: keyof LayerVisibility; label: string; color: string; icon: string }[] = [
  { key: 'trackedVessels',   label: 'Tracked Vessels',      color: '#EF5350', icon: '▲' },
  { key: 'backgroundVessels',label: 'Vessel Traffic',        color: '#29B6F6', icon: '●' },
  { key: 'shippingLanes',    label: 'Shipping Lanes',        color: '#4FC3F7', icon: '—' },
  { key: 'cableRoutes',      label: 'Submarine Cables',      color: '#FFD54F', icon: '⌇' },
  { key: 'riskZones',        label: 'Risk Zones',            color: '#EF9A9A', icon: '◻' },
  { key: 'infrastructure',   label: 'Ports & Infrastructure',color: '#81D4FA', icon: '⚓' },
  { key: 'anomalyEvents',    label: 'Anomaly Events',        color: '#FFA726', icon: '!' },
];

// ── Layer control panel ───────────────────────────────────────────────────────
interface LayerControlPanelProps {
  visibility: LayerVisibility;
  onChange: (key: keyof LayerVisibility, val: boolean) => void;
}

function LayerControlPanel({ visibility, onChange }: LayerControlPanelProps) {
  const [open, setOpen] = useState(false);

  return (
    <Box
      sx={{
        position: 'absolute',
        top: 80,
        left: 12,
        zIndex: 1200,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 0,
        pointerEvents: 'none',
      }}
    >
      {/* Toggle button */}
      <Tooltip title={open ? 'Hide layer controls' : 'Layer controls'} placement="right">
        <Box
          onClick={() => setOpen(o => !o)}
          sx={{
            pointerEvents: 'auto',
            width: 36,
            height: 36,
            borderRadius: '8px',
            background: 'rgba(7,24,41,0.92)',
            border: open
              ? '1px solid rgba(41,182,246,0.7)'
              : '1px solid rgba(41,182,246,0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'border-color 0.2s',
            boxShadow: '0 2px 12px rgba(0,0,0,0.5)',
            '&:hover': { borderColor: 'rgba(41,182,246,0.7)' },
          }}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="2" y="3" width="14" height="2" rx="1" fill={open ? '#29B6F6' : '#78909C'}/>
            <rect x="2" y="8" width="14" height="2" rx="1" fill={open ? '#29B6F6' : '#78909C'}/>
            <rect x="2" y="13" width="14" height="2" rx="1" fill={open ? '#29B6F6' : '#78909C'}/>
            <circle cx="6" cy="4" r="1.5" fill={open ? '#29B6F6' : '#546E7A'}/>
            <circle cx="12" cy="9" r="1.5" fill={open ? '#29B6F6' : '#546E7A'}/>
            <circle cx="8" cy="14" r="1.5" fill={open ? '#29B6F6' : '#546E7A'}/>
          </svg>
        </Box>
      </Tooltip>

      {/* Panel */}
      {open && (
        <Box
          sx={{
            pointerEvents: 'auto',
            mt: '6px',
            background: 'rgba(7,24,41,0.96)',
            border: '1px solid rgba(41,182,246,0.2)',
            borderRadius: '10px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.6)',
            overflow: 'hidden',
            minWidth: 220,
          }}
        >
          {/* Header */}
          <Box
            sx={{
              px: 2,
              py: '10px',
              borderBottom: '1px solid rgba(41,182,246,0.12)',
              display: 'flex',
              alignItems: 'center',
              gap: 1,
            }}
          >
            <svg width="14" height="14" viewBox="0 0 18 18" fill="none">
              <rect x="2" y="3" width="14" height="2" rx="1" fill="#29B6F6"/>
              <rect x="2" y="8" width="14" height="2" rx="1" fill="#29B6F6"/>
              <rect x="2" y="13" width="14" height="2" rx="1" fill="#29B6F6"/>
            </svg>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#90CAF9', letterSpacing: '0.08em', fontFamily: 'Inter,sans-serif' }}>
              MAP LAYERS
            </span>
          </Box>

          {/* Layer rows */}
          {LAYER_META.map(({ key, label, color, icon }) => {
            const on = visibility[key];
            return (
              <Box
                key={key}
                onClick={() => onChange(key, !on)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  px: 2,
                  py: '9px',
                  cursor: 'pointer',
                  borderBottom: '1px solid rgba(255,255,255,0.04)',
                  transition: 'background 0.15s',
                  '&:hover': { background: 'rgba(41,182,246,0.07)' },
                  '&:last-child': { borderBottom: 'none' },
                }}
              >
                {/* Color dot / icon */}
                <Box
                  sx={{
                    width: 18,
                    height: 18,
                    borderRadius: '4px',
                    background: on ? `${color}22` : 'rgba(255,255,255,0.04)',
                    border: `1px solid ${on ? color : 'rgba(255,255,255,0.1)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    transition: 'all 0.15s',
                  }}
                >
                  <span style={{ fontSize: 9, color: on ? color : '#546E7A', fontWeight: 700 }}>{icon}</span>
                </Box>

                {/* Label */}
                <span
                  style={{
                    flex: 1,
                    fontSize: 12,
                    fontFamily: 'Inter,sans-serif',
                    color: on ? '#D0E8F8' : '#546E7A',
                    fontWeight: on ? 500 : 400,
                    transition: 'color 0.15s',
                    userSelect: 'none',
                  }}
                >
                  {label}
                </span>

                {/* Toggle pill */}
                <Box
                  sx={{
                    width: 32,
                    height: 16,
                    borderRadius: '8px',
                    background: on ? `${color}55` : 'rgba(255,255,255,0.08)',
                    border: `1px solid ${on ? color : 'rgba(255,255,255,0.1)'}`,
                    position: 'relative',
                    flexShrink: 0,
                    transition: 'all 0.2s',
                  }}
                >
                  <Box
                    sx={{
                      position: 'absolute',
                      top: '2px',
                      left: on ? '16px' : '2px',
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: on ? color : '#546E7A',
                      transition: 'left 0.2s, background 0.2s',
                    }}
                  />
                </Box>
              </Box>
            );
          })}

          {/* Footer: all on / all off */}
          <Box
            sx={{
              display: 'flex',
              borderTop: '1px solid rgba(41,182,246,0.12)',
            }}
          >
            {(['all-on', 'all-off'] as const).map(action => (
              <Box
                key={action}
                onClick={() => {
                  const val = action === 'all-on';
                  LAYER_META.forEach(({ key }) => onChange(key, val));
                }}
                sx={{
                  flex: 1,
                  py: '7px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  fontSize: 10,
                  fontFamily: 'Inter,sans-serif',
                  fontWeight: 600,
                  letterSpacing: '0.06em',
                  color: action === 'all-on' ? '#29B6F6' : '#546E7A',
                  borderRight: action === 'all-on' ? '1px solid rgba(41,182,246,0.12)' : 'none',
                  transition: 'background 0.15s',
                  '&:hover': { background: 'rgba(41,182,246,0.07)' },
                  userSelect: 'none',
                }}
              >
                {action === 'all-on' ? 'ALL ON' : 'ALL OFF'}
              </Box>
            ))}
          </Box>
        </Box>
      )}
    </Box>
  );
}

// ── Vessel SVG marker factory ────────────────────────────────────────────────
function vesselIcon(vessel: Vessel, selected: boolean) {
  const c = THREAT_COLOR[vessel.threatLevel];
  const dark = vessel.aisStatus === 'dark';
  const spoofed = vessel.aisStatus === 'spoofed';
  const pulse = vessel.threatLevel === 'critical'
    ? `<circle r="22" fill="${c}" opacity="0.0">
         <animate attributeName="r" values="14;24;14" dur="2s" repeatCount="indefinite"/>
         <animate attributeName="opacity" values="0.35;0.0;0.35" dur="2s" repeatCount="indefinite"/>
       </circle>`
    : '';
  const badge = dark ? `<circle cx="11" cy="-12" r="5" fill="#EF5350"/><text x="11" y="-9" font-size="7" fill="white" text-anchor="middle">●</text>`
    : spoofed ? `<circle cx="11" cy="-12" r="5" fill="#FF6F00"/><text x="11" y="-9" font-size="7" fill="white" text-anchor="middle">!</text>`
    : '';
  const ring = selected ? `<circle r="16" fill="none" stroke="white" stroke-width="2" opacity="0.9"/>` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -24 40 48" width="40" height="48">
    ${pulse}
    ${ring}
    <g transform="rotate(${vessel.course},0,0)">
      <polygon points="0,-14 -6,10 0,6 6,10" fill="${c}" stroke="white" stroke-width="1.2" stroke-linejoin="round" opacity="${dark ? 0.5 : 1}"/>
    </g>
    ${badge}
  </svg>`;
  return L.divIcon({ html: svg, className: '', iconSize: [40, 48], iconAnchor: [20, 24] });
}

// ── Anomaly event marker ──────────────────────────────────────────────────────
function anomalyIcon(sev: ThreatLevel) {
  const c = THREAT_COLOR[sev];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -10 20 20" width="20" height="20">
    <circle r="7" fill="${c}" opacity="0.9"/>
    <circle r="7" fill="none" stroke="${c}" opacity="0.4">
      <animate attributeName="r" values="7;13;7" dur="1.8s" repeatCount="indefinite"/>
      <animate attributeName="opacity" values="0.5;0;0.5" dur="1.8s" repeatCount="indefinite"/>
    </circle>
    <text x="0" y="4" font-size="9" fill="white" text-anchor="middle" font-weight="bold">!</text>
  </svg>`;
  return L.divIcon({ html: svg, className: '', iconSize: [20, 20], iconAnchor: [10, 10] });
}

// ── Incident marker ──────────────────────────────────────────────────────────
function incidentIcon(type: IncidentType, sev: ThreatLevel) {
  const c = INCIDENT_COLOR[type];
  const emoji = INCIDENT_ICON[type];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-18 -22 36 44" width="36" height="44">
    <circle r="14" fill="${c}" opacity="0.15">
      <animate attributeName="r" values="14;22;14" dur="2.5s" repeatCount="indefinite"/>
      <animate attributeName="opacity" values="0.25;0;0.25" dur="2.5s" repeatCount="indefinite"/>
    </circle>
    <circle r="14" fill="${c}" opacity="0.85"/>
    <text x="0" y="6" font-size="14" text-anchor="middle">${emoji}</text>
  </svg>`;
  void sev;
  return L.divIcon({ html: svg, className: '', iconSize: [36, 44], iconAnchor: [18, 22] });
}

// ── Infrastructure point icon ─────────────────────────────────────────────────
function infraIcon(type: string) {
  const color = type === 'cable_landing' ? '#FF6F00' : type === 'port' ? '#29B6F6' : '#78909C';
  const shape = type === 'cable_landing' ? '◆' : type === 'port' ? '⚓' : '⊕';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 -8 16 16" width="16" height="16">
    <circle r="7" fill="${color}" opacity="0.9"/>
    <text x="0" y="4" font-size="8" fill="white" text-anchor="middle">${shape}</text>
  </svg>`;
  return L.divIcon({ html: svg, className: '', iconSize: [16, 16], iconAnchor: [8, 8] });
}

// ── Background vessel canvas layer ───────────────────────────────────────────
const BG_COLOR: Record<string, string> = {
  tanker: '#FF8F00',
  container: '#29B6F6',
  bulk: '#78909C',
  general: '#90A4AE',
  fishing: '#66BB6A',
};

const BG_TYPE_ICON: Record<string, string> = {
  tanker: '🛢', container: '📦', bulk: '⚓', general: '🚢', fishing: '🎣',
};

function bgVesselPopupHtml(v: typeof backgroundVessels[0]): string {
  const c = BG_COLOR[v.type];
  const icon = BG_TYPE_ICON[v.type];
  return `
    <div style="min-width:230px;font-family:'Inter',sans-serif;color:#E0E0E0">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
        <div style="font-size:20px">${icon}</div>
        <div>
          <div style="font-weight:700;font-size:13px;letter-spacing:0.02em">${v.name}</div>
          <div style="font-size:10px;color:#888;margin-top:1px">${v.flag} · ${v.type.charAt(0).toUpperCase()+v.type.slice(1)}</div>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;font-size:10px;margin-bottom:10px">
        <div style="color:#666">MMSI</div><div style="font-weight:600">${v.mmsi}</div>
        <div style="color:#666">Speed</div><div style="font-weight:600">${v.speed} kts</div>
        <div style="color:#666">Course</div><div style="font-weight:600">${Math.round(v.course)}°</div>
        <div style="color:#666">Operator</div><div style="font-weight:600;font-size:9px">${v.company}</div>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;
                  padding:6px 10px;border-radius:6px;
                  background:rgba(102,187,106,0.12);
                  border:1px solid rgba(102,187,106,0.3)">
        <span style="font-size:9px;font-weight:700;color:#66BB6A;letter-spacing:0.08em">THREAT ASSESSMENT</span>
        <span style="font-size:11px;font-weight:800;color:#66BB6A">NORMAL</span>
      </div>
      <div style="margin-top:6px;padding:4px 6px;border-radius:4px;background:rgba(255,255,255,0.05)">
        <div style="display:flex;gap:6px;align-items:center">
          <span style="width:8px;height:8px;border-radius:50%;background:${c};display:inline-block;flex-shrink:0"></span>
          <span style="font-size:9px;color:#999">No anomalies detected · AIS ACTIVE</span>
        </div>
      </div>
    </div>`;
}

function BackgroundVesselLayer({ visible }: { visible: boolean }) {
  const map = useMap();
  const { state, dispatch } = useApp();
  const layerRef = useRef<L.LayerGroup | null>(null);
  const flagFilters = state.vesselFilters.flags;

  useEffect(() => {
    if (layerRef.current) {
      map.removeLayer(layerRef.current);
      layerRef.current = null;
    }
    if (!visible) return;

    const renderer = L.canvas({ padding: 0.5 });
    const group = L.layerGroup();

    const visibleVessels = flagFilters.length > 0
      ? backgroundVessels.filter(v => flagFilters.includes(v.flag))
      : backgroundVessels;

    visibleVessels.forEach(v => {
      const marker = L.circleMarker([v.lat, v.lon], {
        radius: 3,
        color: BG_COLOR[v.type],
        fillColor: BG_COLOR[v.type],
        fillOpacity: 0.7,
        weight: 0.5,
        renderer,
        interactive: true,
      } as L.CircleMarkerOptions);

      // Hover tooltip (name + type)
      marker.bindTooltip(
        `<div style="font-size:11px;font-family:Inter,sans-serif"><b>${v.name}</b><br/>${v.flag} · ${v.type}</div>`,
        { sticky: true, className: 'maritime-tooltip' }
      );

      // Click → open the MUI BgVesselDetailPanel (same as /findvessel)
      marker.on('click', () => {
        dispatch({ type: 'SET_SELECTED_BG_VESSEL', payload: v.mmsi });
      });

      marker.on('mouseover', function() {
        (marker as L.CircleMarker).setStyle({ radius: 5, fillOpacity: 1 } as L.CircleMarkerOptions);
      });
      marker.on('mouseout', function() {
        (marker as L.CircleMarker).setStyle({ radius: 3, fillOpacity: 0.7 } as L.CircleMarkerOptions);
      });

      marker.addTo(group);
    });

    group.addTo(map);
    layerRef.current = group;

    return () => {
      if (layerRef.current) {
        map.removeLayer(layerRef.current);
        layerRef.current = null;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, visible, dispatch, flagFilters]);

  return null;
}

// ── Inner component that has access to the map ────────────────────────────────
function MapLayers({ visibility }: { visibility: LayerVisibility }) {
  const map = useMap();
  const { state, dispatch } = useApp();
  const { vessels, anomalyEvents, incidentEvents, selectedVesselId, darkMode, vesselFilters } = state;
  const layersRef = useRef<L.Layer[]>([]);

  // Fly-to handler — triggered by /findvessel command in C3 chat
  useEffect(() => {
    if (!state.mapFlyTo) return;
    const { lat, lon, zoom } = state.mapFlyTo;
    map.flyTo([lat, lon], zoom ?? 9, { animate: true, duration: 1.2 });
    dispatch({ type: 'SET_MAP_FLY_TO', payload: null });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.mapFlyTo]);

  useEffect(() => {
    // Clear all layers
    layersRef.current.forEach(l => map.removeLayer(l));
    layersRef.current = [];

    const add = (layer: L.Layer) => {
      layer.addTo(map);
      layersRef.current.push(layer);
    };

    // ── Risk zones ────────────────────────────────────────────────────────
    if (visibility.riskZones) {
      riskZones.forEach(zone => {
        const poly = L.polygon(
          zone.points.map(p => [p.lat, p.lon] as [number, number]),
          {
            color: zone.color,
            fillColor: zone.color,
            fillOpacity: 0.08,
            weight: 1,
            dashArray: '6,4',
            opacity: 0.5,
          }
        );
        poly.bindTooltip(
          `<div style="font-size:11px;font-weight:600;color:${zone.color}">${zone.name}</div><div style="font-size:10px;max-width:200px">${zone.description}</div>`,
          { sticky: true, className: 'maritime-tooltip' }
        );
        add(poly);
      });
    }

    // ── Shipping lanes ────────────────────────────────────────────────────
    if (visibility.shippingLanes) {
      shippingLanes.forEach(lane => {
        const line = L.polyline(
          lane.points.map(p => [p.lat, p.lon] as [number, number]),
          {
            color: lane.color,
            weight: 2,
            opacity: 0.35,
            dashArray: lane.dashed ? '8,6' : undefined,
          }
        );
        line.bindTooltip(lane.name, { sticky: true });
        add(line);
      });
    }

    // ── Submarine cables ──────────────────────────────────────────────────
    if (visibility.cableRoutes) {
      cableRoutes.forEach(cable => {
        const isAtRisk = incidentEvents.some(e => e.type === 'cable_interference');
        const line = L.polyline(
          cable.points.map(p => [p.lat, p.lon] as [number, number]),
          {
            color: isAtRisk ? '#FF6F00' : '#FFD54F',
            weight: isAtRisk ? 3 : 2,
            opacity: isAtRisk ? 0.9 : 0.55,
            dashArray: '4,5',
          }
        );
        line.bindTooltip(
          `<div style="font-size:11px;font-weight:600;color:#FF6F00">📡 ${cable.name}</div><div style="font-size:10px">Submarine cable route${isAtRisk ? ' — ⚠️ INCIDENT REPORTED' : ''}</div>`,
          { sticky: true }
        );
        add(line);
      });
    }

    // ── Infrastructure points ─────────────────────────────────────────────
    if (visibility.infrastructure) {
      infrastructurePoints.filter(p => p.type === 'cable_landing' || p.type === 'port').forEach(pt => {
        const marker = L.marker([pt.position.lat, pt.position.lon], { icon: infraIcon(pt.type) });
        marker.bindTooltip(`<span style="font-size:10px">${pt.name}</span>`, { sticky: true });
        add(marker);
      });
    }

    // ── Anomaly event markers ──────────────────────────────────────────────
    if (visibility.anomalyEvents) {
      anomalyEvents.slice(0, 20).forEach(evt => {
        const marker = L.marker([evt.position.lat, evt.position.lon], { icon: anomalyIcon(evt.severity), zIndexOffset: 100 });
        marker.bindPopup(`
          <div style="min-width:180px;font-family:sans-serif">
            <div style="font-weight:700;font-size:12px;margin-bottom:4px;color:#FFA726">⚠ ${evt.ruleName}</div>
            <div style="font-size:11px;margin-bottom:4px"><b>${evt.vesselName}</b></div>
            <div style="font-size:10px;color:#888">${new Date(evt.timestamp).toLocaleTimeString()}</div>
            <div style="font-size:10px;margin-top:6px;line-height:1.4">${evt.details.substring(0, 140)}…</div>
          </div>
        `, { maxWidth: 240 });
        add(marker);
      });
    }

    // ── Incident event markers ─────────────────────────────────────────────
    incidentEvents.forEach(evt => {
      const marker = L.marker([evt.position.lat, evt.position.lon], { icon: incidentIcon(evt.type, evt.severity), zIndexOffset: 200 });
      marker.bindPopup(`
        <div style="min-width:200px;font-family:sans-serif">
          <div style="font-weight:700;font-size:13px;margin-bottom:6px;color:${INCIDENT_COLOR[evt.type]}">${INCIDENT_ICON[evt.type]} ${evt.title}</div>
          <div style="font-size:10px;color:#888;margin-bottom:6px">${new Date(evt.timestamp).toLocaleTimeString()}</div>
          <div style="font-size:11px;line-height:1.5">${evt.description}</div>
        </div>
      `, { maxWidth: 260 });
      marker.openPopup();
      add(marker);
    });

    // ── Vessel markers ────────────────────────────────────────────────────
    if (visibility.trackedVessels) {
      const visibleVessels = vesselFilters.flags.length > 0
        ? vessels.filter(v => vesselFilters.flags.includes(v.flag))
        : vessels;
      visibleVessels.forEach(vessel => {
        const selected = vessel.id === selectedVesselId;
        const marker = L.marker([vessel.position.lat, vessel.position.lon], {
          icon: vesselIcon(vessel, selected),
          zIndexOffset: selected ? 500 : vessel.threatLevel === 'critical' ? 400 : 300,
        });

        marker.bindTooltip(
          `<div style="font-size:11px"><b>${vessel.name}</b><br/>${vessel.flag} · ${vessel.type}<br/>
          <span style="color:${THREAT_COLOR[vessel.threatLevel]};font-weight:700">${vessel.threatLevel.toUpperCase()} (${vessel.threatScore})</span> · ${vessel.aisStatus.toUpperCase()}</div>`,
          { permanent: false, sticky: true }
        );

        marker.on('click', () => {
          dispatch({ type: 'SET_SELECTED_VESSEL', payload: vessel.id === selectedVesselId ? null : vessel.id });
        });

        // Track history line for selected vessel
        if (selected && vessel.history.length > 1) {
          const trackLine = L.polyline(
            vessel.history.map(h => [h.position.lat, h.position.lon] as [number, number]),
            { color: THREAT_COLOR[vessel.threatLevel], weight: 1.5, opacity: 0.4, dashArray: '4,3' }
          );
          add(trackLine);
        }

        add(marker);
      });
    }

  }, [map, vessels, anomalyEvents, incidentEvents, selectedVesselId, darkMode, dispatch, visibility, vesselFilters]);

  return null;
}

// ── Tile URL switcher for dark/light ─────────────────────────────────────────
function TileLayerSwitcher({ darkMode }: { darkMode: boolean }) {
  if (darkMode) {
    return (
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com">CARTO</a>'
        maxZoom={19}
      />
    );
  }
  return (
    <TileLayer
      url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com">CARTO</a>'
      maxZoom={19}
    />
  );
}

// ── Public map component ──────────────────────────────────────────────────────
export default function MaritimeMap() {
  const { state } = useApp();

  const [visibility, setVisibility] = useState<LayerVisibility>({
    trackedVessels: true,
    backgroundVessels: true,
    shippingLanes: true,
    cableRoutes: true,
    riskZones: true,
    infrastructure: true,
    anomalyEvents: true,
  });

  const handleLayerChange = (key: keyof LayerVisibility, val: boolean) => {
    setVisibility(prev => ({ ...prev, [key]: val }));
  };

  return (
    <Box sx={{ height: '100%', width: '100%', position: 'relative' }}>
      <style>{`
        .leaflet-container { background: ${state.darkMode ? '#071829' : '#a8c8e8'}; }
        .maritime-tooltip { background: rgba(7,24,41,0.9); border: 1px solid rgba(41,182,246,0.3); color: #E8F4FD; border-radius: 6px; padding: 6px 10px; }
        .leaflet-popup-content-wrapper { background: ${state.darkMode ? '#0D2235' : '#fff'}; color: ${state.darkMode ? '#E8F4FD' : '#1A2332'}; border: 1px solid rgba(41,182,246,0.2); border-radius: 8px; box-shadow: 0 4px 24px rgba(0,0,0,0.4); }
        .leaflet-popup-tip { background: ${state.darkMode ? '#0D2235' : '#fff'}; }
        .leaflet-popup-close-button { color: #90B4CE !important; }
        .maritime-bg-popup .leaflet-popup-content-wrapper { background: rgba(14,14,14,0.97) !important; border: 1px solid rgba(41,182,246,0.2); }
        .maritime-bg-popup .leaflet-popup-tip { background: rgba(14,14,14,0.97) !important; }
        @keyframes pulse-ring { 0%,100%{opacity:.5} 50%{opacity:.1} }
      `}</style>
      <MapContainer
        center={[4.0, 106.0]}
        zoom={6}
        style={{ height: '100%', width: '100%' }}
        zoomControl={true}
        attributionControl={true}
      >
        <TileLayerSwitcher darkMode={state.darkMode} />
        <BackgroundVesselLayer visible={visibility.backgroundVessels} />
        <MapLayers visibility={visibility} />
      </MapContainer>

      {/* Layer control panel — outside MapContainer so MUI z-index works correctly */}
      <LayerControlPanel visibility={visibility} onChange={handleLayerChange} />
    </Box>
  );
}
