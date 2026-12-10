import { createTheme } from '@mui/material/styles';

/**
 * Thin MUI bridge for leftover Material components on padpal-v2.
 * CSS `--pp-*` tokens in `src/design/tokens.css` remain the source of truth.
 */
const ppMuiTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#007aff',
      light: '#0a84ff',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#6b7280',
    },
    error: {
      main: '#dc2626',
    },
    success: {
      main: '#68ed76',
    },
    background: {
      default: '#000000',
      paper: '#1c1c1e',
    },
    text: {
      primary: '#ffffff',
      secondary: 'rgba(255, 255, 255, 0.7)',
      disabled: 'rgba(255, 255, 255, 0.45)',
    },
    divider: 'rgba(255, 255, 255, 0.12)',
  },
  typography: {
    fontFamily: '"Inter", sans-serif',
    button: {
      textTransform: 'none',
      fontWeight: 600,
    },
  },
  shape: {
    borderRadius: 16,
  },
  spacing: 4,
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          minHeight: 44,
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          color: '#ffffff',
        },
      },
    },
    MuiSvgIcon: {
      styleOverrides: {
        root: {
          fontSize: 'var(--pp-icon-md)',
        },
      },
    },
  },
});

export default ppMuiTheme;
