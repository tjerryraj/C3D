import { useState, useMemo } from 'react';
import {
  Box, Typography, TextField, InputAdornment, Chip, Paper, Divider,
  List, ListItemButton, ListItemText, ListItemAvatar, Avatar,
  Tab, Tabs, Grid, Stack, Tooltip, Button, CircularProgress,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import DirectionsBoatIcon from '@mui/icons-material/DirectionsBoat';
import BusinessIcon from '@mui/icons-material/Business';
import PersonIcon from '@mui/icons-material/Person';
import InventoryIcon from '@mui/icons-material/Inventory';
import RouteIcon from '@mui/icons-material/Route';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import GppBadIcon from '@mui/icons-material/GppBad';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import LinkIcon from '@mui/icons-material/Link';
import { MapContainer, TileLayer, Marker, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useApp } from '../../context/AppContext';
import { companies, crewMembers, cargoManifests, voyageRecords, PORT_COORDS } from '../../data/entityData';
import type { EntityType } from '../../types';

// ── Vessel photo lookup by cargo type ────────────────────────────────────────
const VESSEL_PHOTOS: Record<string, string> = {
  container: 'https://images.unsplash.com/photo-1578575437130-527eed3abbec?w=720&q=80',
  tanker:    'https://images.unsplash.com/photo-1612538498456-e861df91d4d0?w=720&q=80',
  bulk:      'https://images.unsplash.com/photo-1494412651409-8963ce7935a7?w=720&q=80',
  general:   'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=720&q=80',
  fishing:   'https://images.unsplash.com/photo-1599394022918-6bdb95516b75?w=720&q=80',
  survey:    'https://images.unsplash.com/photo-1569263979104-865ab7cd8d13?w=720&q=80',
  unknown:   'https://images.unsplash.com/photo-1467377791767-c929b5dc9a23?w=720&q=80',
};

const THREAT_COLOR: Record<string, string> = {
  none: '#66BB6A', low: '#29B6F6', medium: '#FFA726', high: '#EF5350', critical: '#B71C1C',
};

const RISK_COLOR: Record<string, string> = {
  none: '#66BB6A', low: '#29B6F6', medium: '#FFA726', high: '#EF5350',
};

// ── Helpers ───────────────────────────────────────────────────────────────────
function RiskChip({ level }: { level: string }) {
  const c = RISK_COLOR[level] ?? RISK_COLOR.none;
  return (
    <Chip label={level.toUpperCase()} size="small"
      sx={{ background: c + '22', color: c, fontWeight: 700, fontSize: '0.68rem', border: `1px solid ${c}44` }} />
  );
}
function ThreatChip({ level }: { level: string }) {
  const c = THREAT_COLOR[level] ?? THREAT_COLOR.none;
  return (
    <Chip label={`THREAT: ${level.toUpperCase()}`} size="small"
      sx={{ background: c + '22', color: c, fontWeight: 700, fontSize: '0.68rem', border: `1px solid ${c}55` }} />
  );
}
function SanctionBadge() {
  return (
    <Chip icon={<GppBadIcon sx={{ fontSize: 13 }} />} label="SANCTIONED" size="small"
      sx={{ background: '#EF535022', color: '#EF5350', fontWeight: 700, fontSize: '0.68rem', border: '1px solid #EF535044' }} />
  );
}
function FlagBadge({ reason }: { reason?: string }) {
  return (
    <Tooltip title={reason || ''}>
      <Chip icon={<WarningAmberIcon sx={{ fontSize: 13 }} />} label="FLAGGED" size="small"
        sx={{ background: '#FFA72622', color: '#FFA726', fontWeight: 700, fontSize: '0.68rem', border: '1px solid #FFA72644', cursor: reason ? 'help' : 'default' }} />
    </Tooltip>
  );
}
function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <Box sx={{ display: 'flex', gap: 1, py: 0.5 }}>
      <Typography variant="caption" sx={{ color: 'text.secondary', minWidth: 130, flexShrink: 0 }}>{label}</Typography>
      <Typography variant="caption" sx={{ fontWeight: 500 }}>{value}</Typography>
    </Box>
  );
}

// ── Voyage mini-map ───────────────────────────────────────────────────────────
function FitBounds({ bounds }: { bounds: L.LatLngBoundsExpression }) {
  const map = useMap();
  map.fitBounds(bounds, { padding: [24, 24] });
  return null;
}

function VoyageMiniMap({ originName, destName, waypoints }: {
  originName: string; destName: string; waypoints: [number, number][];
}) {
  const originCoord = PORT_COORDS[originName];
  const destCoord   = PORT_COORDS[destName];

  if (!originCoord || !destCoord || (originCoord[0] === 0 && originCoord[1] === 0)) {
    return (
      <Box sx={{ height: 140, borderRadius: 1, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Typography variant="caption" color="text.disabled">Route coordinates unavailable</Typography>
      </Box>
    );
  }

  const routePoints: [number, number][] = [originCoord, ...waypoints, destCoord];
  const bounds = L.latLngBounds(routePoints.map(p => L.latLng(p[0], p[1])));

  const dotIcon = (color: string) => L.divIcon({
    html: `<div style="width:10px;height:10px;border-radius:50%;background:${color};border:2px solid #fff;box-shadow:0 0 6px ${color}88"></div>`,
    className: '', iconSize: [10, 10], iconAnchor: [5, 5],
  });

  return (
    <Box sx={{ height: 160, borderRadius: 1, overflow: 'hidden', border: '1px solid rgba(41,182,246,0.2)', mt: 1 }}>
      <MapContainer
        key={`minimap-${originName}-${destName}`}
        center={[originCoord[0], originCoord[1]]}
        zoom={5}
        style={{ height: '100%', width: '100%' }}
        zoomControl={false}
        attributionControl={false}
        dragging={false}
        scrollWheelZoom={false}
        doubleClickZoom={false}
      >
        <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
        <FitBounds bounds={bounds} />
        <Polyline
          positions={routePoints}
          pathOptions={{ color: '#29B6F6', weight: 2, opacity: 0.85, dashArray: '6,4' }}
        />
        <Marker position={originCoord} icon={dotIcon('#66BB6A')} />
        <Marker position={destCoord}   icon={dotIcon('#FFA726')} />
        {waypoints.map((wp, i) => (
          <Marker key={i} position={wp} icon={dotIcon('#78909C')} />
        ))}
      </MapContainer>
    </Box>
  );
}

// ── Entity detail views ───────────────────────────────────────────────────────

function VesselDetail({ vesselId, onNavigate }: { vesselId: string; onNavigate: (type: EntityType, id: string) => void }) {
  const { state, generateBoardingReport } = useApp();
  const [generating, setGenerating] = useState(false);
  const vessel = state.vessels.find(v => v.id === vesselId);
  if (!vessel) return <Typography>Vessel not found</Typography>;

  const company  = companies.find(c => c.ownedVesselIds.includes(vesselId) || c.operatedVesselIds.includes(vesselId));
  const voyages  = voyageRecords.filter(v => v.vesselId === vesselId);
  const crew     = crewMembers.filter(c => c.currentVesselId === vesselId);
  const cargo    = cargoManifests.filter(c => c.vesselId === vesselId);
  const tColor   = THREAT_COLOR[vessel.threatLevel] ?? THREAT_COLOR.none;
  const photoUrl = vessel.photoUrl ?? VESSEL_PHOTOS[vessel.cargoType] ?? VESSEL_PHOTOS.unknown;

  const handleGenerateReport = () => {
    setGenerating(true);
    // Short delay to give the UI a chance to show the loading state
    setTimeout(() => {
      generateBoardingReport(vesselId);
      setGenerating(false);
    }, 600);
  };

  return (
    <Box>
      {/* Photo */}
      <Box sx={{
        height: 180, borderRadius: 2, overflow: 'hidden', mb: 2, position: 'relative',
        background: '#111', border: `1px solid ${tColor}33`,
      }}>
        <Box
          component="img"
          src={photoUrl}
          alt={vessel.name}
          sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
        />
        {/* Overlay: name + threat */}
        <Box sx={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          background: 'linear-gradient(transparent, rgba(0,0,0,0.85))',
          p: 1.5, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between',
        }}>
          <Box>
            <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#fff', lineHeight: 1.2 }}>{vessel.name}</Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.65)' }}>{vessel.flag} · {vessel.type} · IMO {vessel.imo}</Typography>
          </Box>
          <Stack direction="row" spacing={0.5}>
            <ThreatChip level={vessel.threatLevel} />
            {vessel.sankctioned && <SanctionBadge />}
          </Stack>
        </Box>
      </Box>

      {/* Generate Boarding Report button */}
      <Box sx={{ mb: 2, display: 'flex', justifyContent: 'flex-end' }}>
        <Tooltip title="C3 Assistant will compile a full boarding operations report and post a download link in the chat">
          <span>
            <Button
              variant="contained"
              size="small"
              startIcon={generating
                ? <CircularProgress size={14} color="inherit" />
                : <AutoAwesomeIcon sx={{ fontSize: 16 }} />}
              disabled={generating}
              onClick={handleGenerateReport}
              sx={{
                background: 'linear-gradient(135deg, #1565C0, #0097A7)',
                fontSize: '0.75rem',
                fontWeight: 700,
                letterSpacing: '0.04em',
                px: 2,
                py: 0.75,
                '&:hover': { background: 'linear-gradient(135deg, #1976D2, #00ACC1)' },
                '&.Mui-disabled': { opacity: 0.6 },
              }}
            >
              {generating ? 'Generating…' : 'Generate Boarding Report'}
            </Button>
          </span>
        </Tooltip>
      </Box>

      {/* Threat score bar */}
      <Box sx={{ mb: 2, p: 1.5, borderRadius: 1, background: tColor + '0F', border: `1px solid ${tColor}33` }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.75 }}>
          <Typography variant="caption" fontWeight={700} sx={{ color: tColor, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Threat Score
          </Typography>
          <Typography variant="caption" fontWeight={800} sx={{ color: tColor }}>
            {vessel.threatScore} / 200
          </Typography>
        </Box>
        <Box sx={{ height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
          <Box sx={{ height: '100%', width: `${Math.min(100, (vessel.threatScore / 200) * 100)}%`, background: tColor, borderRadius: 3, transition: 'width 0.4s ease' }} />
        </Box>
        {vessel.activeAnomalies.length > 0 && (
          <Stack direction="row" spacing={0.5} flexWrap="wrap" sx={{ mt: 1 }}>
            {vessel.activeAnomalies.map(a => (
              <Chip key={a} label={a.replace('rule_', '').replace(/_/g, ' ').toUpperCase()}
                size="small" sx={{ fontSize: '0.6rem', height: 16, background: tColor + '22', color: tColor, fontWeight: 700 }} />
            ))}
          </Stack>
        )}
      </Box>

      <Divider sx={{ mb: 1.5 }} />

      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: '0.06em' }}>Vessel Particulars</Typography>
          <Box sx={{ mt: 0.5 }}>
            <InfoRow label="MMSI"          value={vessel.mmsi} />
            <InfoRow label="Callsign"      value={vessel.callsign} />
            <InfoRow label="Flag"          value={vessel.flag} />
            <InfoRow label="Gross Tonnage" value={`${vessel.grossTonnage.toLocaleString()} GT`} />
            <InfoRow label="Year Built"    value={vessel.yearBuilt} />
            <InfoRow label="AIS Status"    value={<Chip label={vessel.aisStatus.toUpperCase()} size="small" sx={{ fontSize: '0.65rem', fontWeight: 700, height: 18 }} />} />
          </Box>
        </Grid>
        <Grid item xs={12} md={6}>
          <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: '0.06em' }}>Current Voyage</Typography>
          <Box sx={{ mt: 0.5 }}>
            <InfoRow label="From"              value={vessel.origin || '—'} />
            <InfoRow label="To"                value={vessel.destination || '—'} />
            <InfoRow label="Speed"             value={`${vessel.speed} kts`} />
            <InfoRow label="Cargo"             value={vessel.cargo} />
            <InfoRow label="Crew Count"        value={vessel.crewCount} />
            <InfoRow label="Crew Nationalities" value={vessel.crewNationalities.join(', ')} />
          </Box>
        </Grid>
      </Grid>

      {vessel.notes && (
        <Paper variant="outlined" sx={{ p: 1.5, mt: 2, background: 'rgba(239,83,80,0.06)', borderColor: 'rgba(239,83,80,0.2)' }}>
          <Typography variant="caption" color="error" fontWeight={700}>ANALYST NOTE</Typography>
          <Typography variant="caption" display="block" sx={{ mt: 0.5, lineHeight: 1.6 }}>{vessel.notes}</Typography>
        </Paper>
      )}

      <Box sx={{ mt: 2 }}>
        {company && (
          <LinkedSection title="Owning / Operating Company">
            <LinkedCard icon={<BusinessIcon fontSize="small" />} label={company.name} sub={`${company.country} · ${company.type}`}
              risk={company.riskLevel} sanctioned={company.sanctioned} onClick={() => onNavigate('company', company.id)} />
          </LinkedSection>
        )}
        {crew.length > 0 && (
          <LinkedSection title={`Current Crew on Board (${crew.length})`}>
            {crew.map(c => (
              <LinkedCard key={c.id} icon={<PersonIcon fontSize="small" />} label={c.name} sub={`${c.rank} · ${c.nationality}`}
                risk={c.riskLevel} flagged={c.flagged} flagReason={c.flagReason} onClick={() => onNavigate('crew', c.id)} />
            ))}
          </LinkedSection>
        )}
        {voyages.length > 0 && (
          <LinkedSection title={`Voyage Records (${voyages.length})`}>
            {voyages.map(v => (
              <LinkedCard key={v.id} icon={<RouteIcon fontSize="small" />} label={`${v.origin} → ${v.destination}`}
                sub={`${v.status.toUpperCase()} · departed ${new Date(v.departure).toLocaleDateString()}`}
                risk={v.status === 'unknown' ? 'medium' : 'none'} onClick={() => onNavigate('voyage', v.id)} />
            ))}
          </LinkedSection>
        )}
        {cargo.length > 0 && (
          <LinkedSection title={`Cargo Manifests (${cargo.length})`}>
            {cargo.map(c => (
              <LinkedCard key={c.id} icon={<InventoryIcon fontSize="small" />} label={c.description.split('—')[0].trim()}
                sub={`${c.type} · ${c.weight > 0 ? c.weight.toLocaleString() + ' ' + c.unit : 'unknown quantity'}`}
                risk={c.flags.length > 0 ? 'high' : 'none'} onClick={() => onNavigate('cargo', c.id)} />
            ))}
          </LinkedSection>
        )}
      </Box>
    </Box>
  );
}

function CompanyDetail({ companyId, onNavigate }: { companyId: string; onNavigate: (type: EntityType, id: string) => void }) {
  const { state } = useApp();
  const company = companies.find(c => c.id === companyId);
  if (!company) return <Typography>Company not found</Typography>;

  const ownedVessels    = state.vessels.filter(v => company.ownedVesselIds.includes(v.id));
  const operatedVessels = state.vessels.filter(v => company.operatedVesselIds.includes(v.id));
  const linkedCompanies = companies.filter(c => company.linkedCompanyIds.includes(c.id));

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, mb: 2 }}>
        <Avatar sx={{ background: RISK_COLOR[company.riskLevel] + '22', color: RISK_COLOR[company.riskLevel], border: `1px solid ${RISK_COLOR[company.riskLevel]}44` }}>
          <BusinessIcon />
        </Avatar>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h6" fontWeight={700}>{company.name}</Typography>
          <Typography variant="caption" color="text.secondary">{company.country} · {company.type.charAt(0).toUpperCase() + company.type.slice(1)}</Typography>
        </Box>
        <Stack direction="row" spacing={0.5} flexWrap="wrap" justifyContent="flex-end">
          <RiskChip level={company.riskLevel} />
          {company.sanctioned && <SanctionBadge />}
        </Stack>
      </Box>
      <Divider sx={{ mb: 1.5 }} />
      <InfoRow label="Registration No." value={company.registrationNumber} />
      <InfoRow label="Established"       value={new Date(company.established).toLocaleDateString()} />
      <InfoRow label="Address"           value={company.address} />
      <Box sx={{ mt: 1.5, p: 1.5, borderRadius: 1, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <Typography variant="caption" sx={{ lineHeight: 1.6 }}>{company.description}</Typography>
      </Box>
      {company.sanctionDetails && (
        <Paper variant="outlined" sx={{ p: 1.5, mt: 1.5, background: 'rgba(239,83,80,0.06)', borderColor: 'rgba(239,83,80,0.2)' }}>
          <Typography variant="caption" color="error" fontWeight={700}>SANCTIONS DETAIL</Typography>
          <Typography variant="caption" display="block" sx={{ mt: 0.5, lineHeight: 1.6 }}>{company.sanctionDetails}</Typography>
        </Paper>
      )}
      <Box sx={{ mt: 2 }}>
        {ownedVessels.length > 0 && (
          <LinkedSection title={`Owned Vessels (${ownedVessels.length})`}>
            {ownedVessels.map(v => (
              <LinkedCard key={v.id} icon={<DirectionsBoatIcon fontSize="small" />} label={v.name}
                sub={`${v.flag} · ${v.type} · Score ${v.threatScore}`}
                risk={v.threatLevel === 'none' ? 'none' : v.threatLevel} sanctioned={v.sankctioned}
                onClick={() => onNavigate('vessel', v.id)} />
            ))}
          </LinkedSection>
        )}
        {operatedVessels.length > 0 && (
          <LinkedSection title={`Operated Vessels (${operatedVessels.length})`}>
            {operatedVessels.map(v => (
              <LinkedCard key={v.id} icon={<DirectionsBoatIcon fontSize="small" />} label={v.name}
                sub={`${v.flag} · ${v.type}`}
                risk={v.threatLevel === 'none' ? 'none' : v.threatLevel}
                onClick={() => onNavigate('vessel', v.id)} />
            ))}
          </LinkedSection>
        )}
        {linkedCompanies.length > 0 && (
          <LinkedSection title={`Linked Entities (${linkedCompanies.length})`}>
            {linkedCompanies.map(c => (
              <LinkedCard key={c.id} icon={<LinkIcon fontSize="small" />} label={c.name}
                sub={`${c.country} · ${c.type}`}
                risk={c.riskLevel} sanctioned={c.sanctioned} onClick={() => onNavigate('company', c.id)} />
            ))}
          </LinkedSection>
        )}
      </Box>
    </Box>
  );
}

function CrewDetail({ crewId, onNavigate }: { crewId: string; onNavigate: (type: EntityType, id: string) => void }) {
  const { state } = useApp();
  const crew = crewMembers.find(c => c.id === crewId);
  if (!crew) return <Typography>Crew member not found</Typography>;

  const currentVessel = crew.currentVesselId ? state.vessels.find(v => v.id === crew.currentVesselId) : null;

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, mb: 2 }}>
        <Avatar sx={{ background: RISK_COLOR[crew.riskLevel] + '22', color: RISK_COLOR[crew.riskLevel], border: `1px solid ${RISK_COLOR[crew.riskLevel]}44`, width: 48, height: 48 }}>
          <PersonIcon />
        </Avatar>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h6" fontWeight={700}>{crew.name}</Typography>
          <Typography variant="caption" color="text.secondary">{crew.rank} · {crew.nationality}</Typography>
        </Box>
        <Stack direction="row" spacing={0.5} flexWrap="wrap" justifyContent="flex-end">
          <RiskChip level={crew.riskLevel} />
          {crew.flagged && <FlagBadge reason={crew.flagReason} />}
        </Stack>
      </Box>
      <Divider sx={{ mb: 1.5 }} />
      <InfoRow label="Date of Birth"  value={new Date(crew.dateOfBirth).toLocaleDateString()} />
      <InfoRow label="Passport No."   value={crew.passportNumber} />
      <InfoRow label="Seaman's Book"  value={crew.seamansBookNumber} />
      <InfoRow label="Nationality"    value={crew.nationality} />
      {crew.flagReason && (
        <Paper variant="outlined" sx={{ p: 1.5, mt: 1.5, background: 'rgba(255,167,38,0.06)', borderColor: 'rgba(255,167,38,0.25)' }}>
          <Typography variant="caption" sx={{ color: '#FFA726', fontWeight: 700 }}>INTELLIGENCE FLAG</Typography>
          <Typography variant="caption" display="block" sx={{ mt: 0.5, lineHeight: 1.6 }}>{crew.flagReason}</Typography>
        </Paper>
      )}
      <Box sx={{ mt: 2 }}>
        {currentVessel && (
          <LinkedSection title="Currently Assigned To">
            <LinkedCard icon={<DirectionsBoatIcon fontSize="small" />} label={currentVessel.name}
              sub={`${currentVessel.flag} · ${currentVessel.type} · Score ${currentVessel.threatScore}`}
              risk={currentVessel.threatLevel === 'none' ? 'none' : currentVessel.threatLevel}
              onClick={() => onNavigate('vessel', currentVessel.id)} />
          </LinkedSection>
        )}
        {crew.voyageHistory.length > 0 && (
          <LinkedSection title={`Voyage History (${crew.voyageHistory.length})`}>
            {crew.voyageHistory.map(h => (
              <LinkedCard key={h.voyageId} icon={<RouteIcon fontSize="small" />}
                label={`${h.vesselName} — ${h.role}`}
                sub={`${h.origin} → ${h.destination} · ${new Date(h.from).toLocaleDateString()} – ${h.to ? new Date(h.to).toLocaleDateString() : 'present'}`}
                risk="none" onClick={() => onNavigate('vessel', h.vesselId)} />
            ))}
          </LinkedSection>
        )}
      </Box>
    </Box>
  );
}

function CargoDetail({ cargoId, onNavigate }: { cargoId: string; onNavigate: (type: EntityType, id: string) => void }) {
  const { state } = useApp();
  const cargo = cargoManifests.find(c => c.id === cargoId);
  if (!cargo) return <Typography>Cargo not found</Typography>;

  const vessel = state.vessels.find(v => v.id === cargo.vesselId);
  const voyage = voyageRecords.find(v => v.id === cargo.voyageId);
  const risk = cargo.flags.length > 2 ? 'high' : cargo.flags.length > 0 ? 'medium' : 'none';

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, mb: 2 }}>
        <Avatar sx={{ background: RISK_COLOR[risk] + '22', color: RISK_COLOR[risk], border: `1px solid ${RISK_COLOR[risk]}44` }}>
          <InventoryIcon />
        </Avatar>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h6" fontWeight={700}>{cargo.description.split('—')[0].trim()}</Typography>
          <Typography variant="caption" color="text.secondary">{cargo.type}{cargo.hazardClass ? ` · ${cargo.hazardClass}` : ''}</Typography>
        </Box>
        <RiskChip level={risk} />
      </Box>
      <Divider sx={{ mb: 1.5 }} />
      <InfoRow label="Quantity"         value={cargo.weight > 0 ? `${cargo.weight.toLocaleString()} ${cargo.unit}` : 'Unknown'} />
      <InfoRow label="Shipper"          value={cargo.shipper} />
      <InfoRow label="Consignee"        value={cargo.consignee} />
      <InfoRow label="Origin"           value={cargo.origin} />
      <InfoRow label="Destination"      value={cargo.destination} />
      <InfoRow label="Declaration Date" value={new Date(cargo.declarationDate).toLocaleDateString()} />
      {cargo.flags.length > 0 && (
        <Paper variant="outlined" sx={{ p: 1.5, mt: 1.5, background: 'rgba(239,83,80,0.06)', borderColor: 'rgba(239,83,80,0.2)' }}>
          <Typography variant="caption" color="error" fontWeight={700}>COMPLIANCE FLAGS ({cargo.flags.length})</Typography>
          {cargo.flags.map((f, i) => (
            <Box key={i} sx={{ display: 'flex', gap: 1, mt: 0.5 }}>
              <Typography variant="caption" color="error">⚠</Typography>
              <Typography variant="caption" sx={{ lineHeight: 1.5 }}>{f}</Typography>
            </Box>
          ))}
        </Paper>
      )}
      <Box sx={{ mt: 2 }}>
        {vessel && (
          <LinkedSection title="Carried On">
            <LinkedCard icon={<DirectionsBoatIcon fontSize="small" />} label={vessel.name}
              sub={`${vessel.flag} · ${vessel.type}`}
              risk={vessel.threatLevel === 'none' ? 'none' : vessel.threatLevel}
              onClick={() => onNavigate('vessel', vessel.id)} />
          </LinkedSection>
        )}
        {voyage && (
          <LinkedSection title="Voyage">
            <LinkedCard icon={<RouteIcon fontSize="small" />} label={`${voyage.origin} → ${voyage.destination}`}
              sub={`${voyage.status.toUpperCase()} · ${new Date(voyage.departure).toLocaleDateString()}`}
              risk={voyage.status === 'unknown' ? 'medium' : 'none'}
              onClick={() => onNavigate('voyage', voyage.id)} />
          </LinkedSection>
        )}
      </Box>
    </Box>
  );
}

function VoyageDetail({ voyageId, onNavigate }: { voyageId: string; onNavigate: (type: EntityType, id: string) => void }) {
  const { state } = useApp();
  const voyage = voyageRecords.find(v => v.id === voyageId);
  if (!voyage) return <Typography>Voyage not found</Typography>;

  const vessel  = state.vessels.find(v => v.id === voyage.vesselId);
  const crew    = crewMembers.filter(c => voyage.crewIds.includes(c.id));
  const cargo   = cargoManifests.filter(c => voyage.cargoIds.includes(c.id));
  const company = companies.find(c => c.id === voyage.companyId);
  const risk    = voyage.status === 'unknown' ? 'high' : voyage.status === 'diverted' ? 'medium' : 'none';

  // Build waypoints from vessel history
  const vesselWaypoints: [number, number][] = vessel
    ? vessel.history.map(h => [h.position.lat, h.position.lon])
    : [];

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, mb: 2 }}>
        <Avatar sx={{ background: RISK_COLOR[risk] + '22', color: RISK_COLOR[risk], border: `1px solid ${RISK_COLOR[risk]}44` }}>
          <RouteIcon />
        </Avatar>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h6" fontWeight={700}>{voyage.origin} → {voyage.destination}</Typography>
          <Typography variant="caption" color="text.secondary">{voyage.vesselName} · {voyage.id.toUpperCase()}</Typography>
        </Box>
        <RiskChip level={risk} />
      </Box>

      {/* Route mini-map */}
      <VoyageMiniMap
        originName={voyage.origin}
        destName={voyage.destination}
        waypoints={vesselWaypoints}
      />

      <Divider sx={{ my: 1.5 }} />

      <InfoRow label="Status"      value={<Chip label={voyage.status.toUpperCase()} size="small" sx={{ fontSize: '0.65rem', fontWeight: 700, height: 18 }} />} />
      <InfoRow label="Departure"   value={new Date(voyage.departure).toLocaleString()} />
      <InfoRow label="Arrival"     value={voyage.arrival ? new Date(voyage.arrival).toLocaleString() : 'In progress'} />
      <InfoRow label="Origin"      value={voyage.origin} />
      <InfoRow label="Destination" value={voyage.destination} />

      <Box sx={{ mt: 2 }}>
        {vessel && (
          <LinkedSection title="Vessel">
            <LinkedCard icon={<DirectionsBoatIcon fontSize="small" />} label={vessel.name}
              sub={`${vessel.flag} · ${vessel.type} · Score ${vessel.threatScore}`}
              risk={vessel.threatLevel === 'none' ? 'none' : vessel.threatLevel} sanctioned={vessel.sankctioned}
              onClick={() => onNavigate('vessel', vessel.id)} />
          </LinkedSection>
        )}
        {company && (
          <LinkedSection title="Operating Company">
            <LinkedCard icon={<BusinessIcon fontSize="small" />} label={company.name}
              sub={`${company.country} · ${company.type}`}
              risk={company.riskLevel} sanctioned={company.sanctioned}
              onClick={() => onNavigate('company', company.id)} />
          </LinkedSection>
        )}
        {crew.length > 0 && (
          <LinkedSection title={`Crew (${crew.length})`}>
            {crew.map(c => (
              <LinkedCard key={c.id} icon={<PersonIcon fontSize="small" />} label={c.name}
                sub={`${c.rank} · ${c.nationality}`}
                risk={c.riskLevel} flagged={c.flagged} onClick={() => onNavigate('crew', c.id)} />
            ))}
          </LinkedSection>
        )}
        {cargo.length > 0 && (
          <LinkedSection title={`Cargo (${cargo.length})`}>
            {cargo.map(c => (
              <LinkedCard key={c.id} icon={<InventoryIcon fontSize="small" />}
                label={c.description.split('—')[0].trim()}
                sub={c.type}
                risk={c.flags.length > 0 ? 'high' : 'none'} onClick={() => onNavigate('cargo', c.id)} />
            ))}
          </LinkedSection>
        )}
      </Box>
    </Box>
  );
}

// ── Shared sub-components ─────────────────────────────────────────────────────

function LinkedSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box sx={{ mb: 2 }}>
      <Typography variant="caption" color="text.secondary" fontWeight={700}
        sx={{ textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', mb: 0.75 }}>
        {title}
      </Typography>
      <Stack spacing={0.5}>{children}</Stack>
    </Box>
  );
}

function LinkedCard({
  icon, label, sub, risk, sanctioned, flagged, flagReason, onClick,
}: {
  icon: React.ReactNode; label: string; sub: string;
  risk: string; sanctioned?: boolean; flagged?: boolean; flagReason?: string;
  onClick: () => void;
}) {
  const color = RISK_COLOR[risk] || RISK_COLOR.none;
  return (
    <Paper onClick={onClick} variant="outlined" sx={{
      p: 1, display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer', transition: 'all 0.15s',
      borderColor: 'rgba(255,255,255,0.08)',
      '&:hover': { borderColor: color + '66', background: color + '0A', transform: 'translateX(2px)' },
    }}>
      <Box sx={{ color, flexShrink: 0 }}>{icon}</Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="caption" fontWeight={600} noWrap>{label}</Typography>
        <Typography variant="caption" display="block" color="text.secondary" sx={{ fontSize: '0.68rem' }} noWrap>{sub}</Typography>
      </Box>
      <Stack direction="row" spacing={0.5} flexShrink={0}>
        {sanctioned && <GppBadIcon sx={{ fontSize: 14, color: '#EF5350' }} />}
        {flagged && <Tooltip title={flagReason || 'Flagged'}><WarningAmberIcon sx={{ fontSize: 14, color: '#FFA726' }} /></Tooltip>}
        <OpenInNewIcon sx={{ fontSize: 14, color: 'text.disabled' }} />
      </Stack>
    </Paper>
  );
}

function ResultRow({
  icon, primary, secondary, riskLevel, sanctioned, flagged, selected, onClick,
}: {
  icon: React.ReactNode; primary: string; secondary: string;
  riskLevel: string; sanctioned?: boolean; flagged?: boolean;
  selected: boolean; onClick: () => void;
}) {
  const color = RISK_COLOR[riskLevel] || RISK_COLOR.none;
  return (
    <ListItemButton selected={selected} onClick={onClick} sx={{
      borderRadius: 1, mb: 0.5,
      border: selected ? `1px solid ${color}44` : '1px solid transparent',
      background: selected ? color + '11' : 'transparent',
    }}>
      <ListItemAvatar sx={{ minWidth: 40 }}>
        <Avatar sx={{ width: 32, height: 32, background: color + '22', color, border: `1px solid ${color}33` }}>
          {icon}
        </Avatar>
      </ListItemAvatar>
      <ListItemText
        primary={<Typography variant="caption" fontWeight={600} noWrap>{primary}</Typography>}
        secondary={<Typography variant="caption" sx={{ fontSize: '0.68rem', color: 'text.secondary' }} noWrap>{secondary}</Typography>}
      />
      <Stack direction="column" spacing={0.25} alignItems="flex-end" flexShrink={0}>
        {sanctioned && <GppBadIcon sx={{ fontSize: 13, color: '#EF5350' }} />}
        {flagged && <WarningAmberIcon sx={{ fontSize: 13, color: '#FFA726' }} />}
        {riskLevel !== 'none' && <Box sx={{ width: 6, height: 6, borderRadius: '50%', background: color }} />}
      </Stack>
    </ListItemButton>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function EntityBrowser() {
  const { state } = useApp();
  const [tab, setTab] = useState(0);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<{ type: EntityType; id: string } | null>(null);

  const tabTypes: EntityType[] = ['vessel', 'company', 'crew', 'cargo', 'voyage'];
  const tabLabels = ['Vessels', 'Companies', 'Crew', 'Cargo', 'Voyages'];
  const tabIcons = [
    <DirectionsBoatIcon sx={{ fontSize: 16 }} />,
    <BusinessIcon sx={{ fontSize: 16 }} />,
    <PersonIcon sx={{ fontSize: 16 }} />,
    <InventoryIcon sx={{ fontSize: 16 }} />,
    <RouteIcon sx={{ fontSize: 16 }} />,
  ];

  const results = useMemo(() => {
    const q = search.toLowerCase();
    const type = tabTypes[tab];
    if (type === 'vessel') {
      return state.vessels
        .filter(v => !q || v.name.toLowerCase().includes(q) || v.mmsi.includes(q) || v.imo.toLowerCase().includes(q) || v.owner.toLowerCase().includes(q))
        .map(v => ({
          id: v.id, primary: v.name,
          secondary: `${v.flag} · ${v.type} · ${v.owner}`,
          riskLevel: v.threatLevel, sanctioned: v.sankctioned, flagged: false,
        }));
    }
    if (type === 'company') {
      return companies
        .filter(c => !q || c.name.toLowerCase().includes(q) || c.country.toLowerCase().includes(q))
        .map(c => ({ id: c.id, primary: c.name, secondary: `${c.country} · ${c.type}`, riskLevel: c.riskLevel, sanctioned: c.sanctioned, flagged: false }));
    }
    if (type === 'crew') {
      return crewMembers
        .filter(c => !q || c.name.toLowerCase().includes(q) || c.nationality.toLowerCase().includes(q) || c.rank.toLowerCase().includes(q))
        .map(c => ({ id: c.id, primary: c.name, secondary: `${c.rank} · ${c.nationality}`, riskLevel: c.riskLevel, sanctioned: false, flagged: c.flagged }));
    }
    if (type === 'cargo') {
      return cargoManifests
        .filter(c => !q || c.description.toLowerCase().includes(q) || c.type.toLowerCase().includes(q))
        .map(c => ({
          id: c.id, primary: c.description.split('—')[0].trim(),
          secondary: `${c.type} · ${c.origin} → ${c.destination}`,
          riskLevel: c.flags.length > 2 ? 'high' : c.flags.length > 0 ? 'medium' : 'none',
          sanctioned: false, flagged: c.flags.length > 0,
        }));
    }
    return voyageRecords
      .filter(v => !q || v.vesselName.toLowerCase().includes(q) || v.origin.toLowerCase().includes(q) || v.destination.toLowerCase().includes(q))
      .map(v => ({
        id: v.id, primary: `${v.origin} → ${v.destination}`,
        secondary: `${v.vesselName} · ${v.status.toUpperCase()}`,
        riskLevel: v.status === 'unknown' ? 'high' : 'none',
        sanctioned: false, flagged: v.status === 'unknown',
      }));
  }, [tab, search, state.vessels]);

  const navigate = (type: EntityType, id: string) => {
    const newTab = tabTypes.indexOf(type);
    if (newTab >= 0) setTab(newTab);
    setSelected({ type, id });
  };

  return (
    <Box sx={{ height: 'calc(100vh - 96px)', display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Typography variant="h5" fontWeight={800} letterSpacing="0.04em">VVOCC</Typography>
          <Chip label="Vessel, Voyage, Organisation, Crew & Cargo" size="small"
            sx={{ fontSize: '0.65rem', fontWeight: 600, background: 'rgba(41,182,246,0.12)', color: '#29B6F6', border: '1px solid rgba(41,182,246,0.25)' }} />
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Browse and cross-reference vessels, companies, crew, cargo, and voyage records. Click any linked item to navigate.
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', gap: 2, flex: 1, minHeight: 0 }}>
        {/* Left panel */}
        <Paper sx={{ width: 300, flexShrink: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <Box sx={{ p: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
            <TextField size="small" fullWidth placeholder="Search entities…" value={search}
              onChange={e => { setSearch(e.target.value); }}
              InputProps={{
                startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} /></InputAdornment>,
              }}
              sx={{ mb: 1 }}
            />
            <Tabs value={tab} onChange={(_, v) => { setTab(v); setSelected(null); }}
              variant="scrollable" scrollButtons="auto"
              sx={{ minHeight: 36, '& .MuiTab-root': { minHeight: 36, minWidth: 0, px: 1 } }}
            >
              {tabLabels.map((label, i) => (
                <Tab key={label} icon={tabIcons[i]} iconPosition="start" label={label} sx={{ fontSize: '0.72rem' }} />
              ))}
            </Tabs>
          </Box>
          <Box sx={{ flex: 1, overflow: 'auto', p: 1 }}>
            <Typography variant="caption" color="text.secondary" sx={{ px: 1, display: 'block', mb: 0.5 }}>
              {results.length} result{results.length !== 1 ? 's' : ''}
            </Typography>
            <List dense disablePadding>
              {results.map(r => (
                <ResultRow key={r.id}
                  icon={tabIcons[tab]}
                  primary={r.primary} secondary={r.secondary}
                  riskLevel={r.riskLevel} sanctioned={r.sanctioned} flagged={r.flagged}
                  selected={selected?.id === r.id}
                  onClick={() => setSelected({ type: tabTypes[tab], id: r.id })}
                />
              ))}
              {results.length === 0 && (
                <Box sx={{ p: 3, textAlign: 'center' }}>
                  <Typography variant="caption" color="text.disabled">No results found</Typography>
                </Box>
              )}
            </List>
          </Box>
        </Paper>

        {/* Right detail panel */}
        <Paper sx={{ flex: 1, overflow: 'auto', p: 2.5 }}>
          {!selected ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 2 }}>
              <Box sx={{ fontSize: 48, opacity: 0.25 }}>{tabIcons[tab]}</Box>
              <Typography color="text.disabled" variant="body2">
                Select a {tabTypes[tab]} from the list to view details and linked entities
              </Typography>
            </Box>
          ) : selected.type === 'vessel' ? (
            <VesselDetail vesselId={selected.id} onNavigate={navigate} />
          ) : selected.type === 'company' ? (
            <CompanyDetail companyId={selected.id} onNavigate={navigate} />
          ) : selected.type === 'crew' ? (
            <CrewDetail crewId={selected.id} onNavigate={navigate} />
          ) : selected.type === 'cargo' ? (
            <CargoDetail cargoId={selected.id} onNavigate={navigate} />
          ) : (
            <VoyageDetail voyageId={selected.id} onNavigate={navigate} />
          )}
        </Paper>
      </Box>
    </Box>
  );
}
