import { Box } from '@mui/material';
import MaritimeMap from '../map/MaritimeMap';
import {
  BreakingNewsBanner,
  VesselDetailPanel,
  BgVesselDetailPanel,
  AlertFeedPanel,
  MapStatsStrip,
  C3NotificationPanel,
  MapLegend,
  VesselFilterWidget,
} from '../map/MapOverlays';
import { useApp } from '../../context/AppContext';

export default function Dashboard() {
  const { state } = useApp();

  return (
    <Box sx={{
      position: 'relative',
      height: 'calc(100vh - 56px)',
      overflow: 'hidden',
    }}>
      {/* Full-screen map */}
      <MaritimeMap />

      {/* Breaking news banner (top) */}
      <BreakingNewsBanner />

      {/* Right side: alert feed */}
      <AlertFeedPanel />

      {/* Left side: selected vessel detail (tracked or background) */}
      <VesselDetailPanel />
      <BgVesselDetailPanel />

      {/* Bottom center: stats strip */}
      <MapStatsStrip />

      {/* Top left: active vessel filters (only visible when filters are set) */}
      <VesselFilterWidget />

      {/* Bottom left: map legend */}
      <MapLegend />

      {/* Bottom right: C3 notification popup */}
      <C3NotificationPanel />
    </Box>
  );
}
