import { createTheme } from '@mui/material/styles';

export const getTheme = (mode: 'light' | 'dark') =>
  createTheme({
    palette: {
      mode,
      primary: {
        main: mode === 'dark' ? '#29B6F6' : '#1565C0',
        dark: mode === 'dark' ? '#0288D1' : '#0D47A1',
        light: mode === 'dark' ? '#81D4FA' : '#42A5F5',
      },
      secondary: { main: '#0097A7', dark: '#00838F', light: '#4DD0E1' },
      background: {
        default: mode === 'dark' ? '#0A0A0A' : '#F0F4F8',
        paper: mode === 'dark' ? '#141414' : '#FFFFFF',
      },
      error: { main: '#EF5350' },
      warning: { main: '#FFA726' },
      info: { main: '#29B6F6' },
      success: { main: '#66BB6A' },
      text: {
        primary: mode === 'dark' ? '#E0E0E0' : '#1A2332',
        secondary: mode === 'dark' ? '#808080' : '#546E7A',
      },
      divider: mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)',
    },
    typography: {
      fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
      h4: { fontWeight: 700, letterSpacing: '-0.5px' },
      h5: { fontWeight: 600 },
      h6: { fontWeight: 600 },
      subtitle1: { fontWeight: 500 },
      subtitle2: { fontWeight: 500, fontSize: '0.8rem' },
      caption: { fontSize: '0.72rem' },
    },
    shape: { borderRadius: 8 },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            background: mode === 'dark' ? '#0A0A0A' : '#F0F4F8',
            minHeight: '100vh',
          },
          '::-webkit-scrollbar': { width: '5px', height: '5px' },
          '::-webkit-scrollbar-track': { background: 'transparent' },
          '::-webkit-scrollbar-thumb': {
            background: mode === 'dark' ? '#2A2A2A' : '#B0BEC5',
            borderRadius: '3px',
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            border: mode === 'dark' ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(0,0,0,0.08)',
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            border: mode === 'dark' ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(0,0,0,0.08)',
          },
        },
      },
      MuiChip: { styleOverrides: { root: { fontWeight: 600, fontSize: '0.72rem' } } },
      MuiTableCell: {
        styleOverrides: {
          head: {
            fontWeight: 700, fontSize: '0.72rem',
            textTransform: 'uppercase', letterSpacing: '0.07em',
            color: mode === 'dark' ? '#606060' : '#546E7A',
            background: mode === 'dark' ? '#111111' : '#F5F5F5',
          },
        },
      },
      MuiButton: { styleOverrides: { root: { fontWeight: 600, textTransform: 'none' } } },
      MuiDrawer: {
        styleOverrides: {
          paper: {
            background: mode === 'dark' ? '#0D0D0D' : '#0D47A1',
            borderRight: mode === 'dark' ? '1px solid rgba(255,255,255,0.05)' : 'none',
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            backgroundImage: 'none',
            background: mode === 'dark' ? '#111111' : '#ffffff',
          },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: { fontWeight: 600, fontSize: '0.78rem', textTransform: 'none', minHeight: 40 },
        },
      },
    },
  });
