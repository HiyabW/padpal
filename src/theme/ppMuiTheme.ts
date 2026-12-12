/**
 * @fileoverview MUI theme bridge mapping PadPal design tokens onto Material components.
 */

import { createTheme } from '@mui/material/styles';

/**
 * Builds the MUI theme for the Material components still in use. The CSS `--pp-*` tokens in
 * `src/design/tokens.css` remain the source of truth.
 * @param mode - Color scheme.
 * @returns The MUI theme.
 */
export function createPpMuiTheme(mode: 'dark' | 'light' = 'dark') {
  const dark = mode !== 'light';
  return createTheme({
    palette: {
      mode: dark ? 'dark' : 'light',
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
        default: dark ? '#000000' : '#f5f5f7',
        paper: dark ? '#1c1c1e' : '#ffffff',
      },
      text: {
        primary: dark ? '#ffffff' : '#000000',
        secondary: dark ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.62)',
        disabled: dark ? 'rgba(255, 255, 255, 0.45)' : 'rgba(0, 0, 0, 0.38)',
      },
      divider: dark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)',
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
            color: 'var(--pp-color-text-primary)',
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
}

/**
 * Default (dark) MUI theme.
 */
const ppMuiTheme = createPpMuiTheme('dark');

export default ppMuiTheme;
