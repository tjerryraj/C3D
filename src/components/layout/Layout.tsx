import { Box } from '@mui/material';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import C3FloatingChat from '../assistant/C3AssistantFloatingChat';
import C3TourManager from '../tour/C3TourManager';

export default function Layout() {
  const location = useLocation();
  const isMap = location.pathname === '/';

  return (
    <Box sx={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <TopBar />
      <Sidebar />
      <Box
        component="main"
        sx={{
          flex: 1,
          overflow: isMap ? 'hidden' : 'auto',
          mt: '56px',
          p: isMap ? 0 : 2.5,
          minWidth: 0,
          position: 'relative',
        }}
      >
        <Outlet />
      </Box>
      <C3FloatingChat />
      <C3TourManager />
    </Box>
  );
}
