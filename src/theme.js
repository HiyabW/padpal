import { createTheme } from "@mui/material/styles";

/**
 * MUI theme mapped to PadPal design tokens (see src/index.css :root).
 * CSS variables remain the source of truth for non-MUI styles.
 */
const theme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#3A8FE5",
    },
    secondary: {
      main: "#8E8E8E",
    },
    error: {
      main: "#ED4956",
    },
    success: {
      main: "#1B7F4A",
    },
    background: {
      default: "#FAFAFA",
      paper: "#FFFFFF",
    },
    inverse: {
      main: "#090A11",
      contrastText: "#DEE0EC",
    },
    text: {
      primary: "#12141C",
      secondary: "#8E8E8E",
    },
    divider: "rgba(18, 20, 28, 0.08)",
  },
  typography: {
    fontFamily: '"Inter", sans-serif',
    h1: {
      fontFamily: '"DM Serif Display", serif',
      fontSize: "28px",
      fontWeight: 400,
    },
    h2: {
      fontFamily: '"DM Serif Display", serif',
      fontSize: "22px",
      fontWeight: 400,
    },
    h3: {
      fontFamily: '"Inter", sans-serif',
      fontSize: "17px",
      fontWeight: 600,
    },
    body1: {
      fontFamily: '"Inter", sans-serif',
      fontSize: "15px",
    },
    body2: {
      fontFamily: '"Inter", sans-serif',
      fontSize: "13px",
    },
    caption: {
      fontFamily: '"Inter", sans-serif',
      fontSize: "12px",
    },
    button: {
      fontFamily: '"Inter", sans-serif',
      textTransform: "none",
      fontWeight: 600,
    },
  },
  shape: {
    borderRadius: 12,
  },
  spacing: 4,
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          minHeight: 44,
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          width: 44,
          height: 44,
        },
      },
    },
  },
});

export default theme;
