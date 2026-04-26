import { useMemo } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { getTheme } from './theme';
import { AppProvider, useApp } from './context/AppContext';
import Layout from './components/layout/Layout';
import Dashboard from './components/dashboard/Dashboard';
import VesselList from './components/vessels/VesselList';
import AnomalyManager from './components/anomaly/AnomalyManager';
import ThreatAssessment from './components/threats/ThreatAssessment';
import NewsFeed from './components/news/NewsFeed';
import EntityBrowser from './components/entities/EntityBrowser';
import InformationGap from './components/gaps/InformationGap';

function ThemedApp() {
  const { state } = useApp();
  const theme = useMemo(() => getTheme(state.darkMode ? 'dark' : 'light'), [state.darkMode]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="vessels" element={<VesselList />} />
            <Route path="anomaly" element={<AnomalyManager />} />
            <Route path="threats" element={<ThreatAssessment />} />
            <Route path="news" element={<NewsFeed />} />
            <Route path="entities" element={<EntityBrowser />} />
            <Route path="gaps" element={<InformationGap />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default function App() {
  return (
    <AppProvider>
      <ThemedApp />
    </AppProvider>
  );
}
