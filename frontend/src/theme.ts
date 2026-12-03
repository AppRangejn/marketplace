import type { LinkProps } from '@mui/material';
import { alpha, createTheme } from '@mui/material/styles';
import { LinkBehavior } from './components/common/LinkBehavior';

const BRAND = '#0D7C70';
const BRAND_DARK = '#0A6359';
const ACCENT = '#F5A524';
const TEXT = '#1F2933';
const TEXT_MUTED = '#5F6B76';
const BORDER = '#E3E7EA';

export const theme = createTheme({
  palette: {
    primary: { main: BRAND, dark: BRAND_DARK, contrastText: '#fff' },
    secondary: { main: ACCENT, contrastText: TEXT },
    success: { main: '#1E8E4E' },
    warning: { main: '#E08600' },
    error: { main: '#D23B3B' },
    info: { main: '#2F6FD0' },
    background: { default: '#F4F6F7', paper: '#FFFFFF' },
    text: { primary: TEXT, secondary: TEXT_MUTED },
    divider: BORDER,
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily:
      '"Inter Variable", "Inter", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    fontSize: 14,
    h1: { fontWeight: 700, fontSize: '1.75rem', lineHeight: 1.25 },
    h2: { fontWeight: 700, fontSize: '1.5rem', lineHeight: 1.3 },
    h3: { fontWeight: 700, fontSize: '1.5rem', lineHeight: 1.3 },
    h4: { fontWeight: 700, fontSize: '1.25rem', lineHeight: 1.35 },
    h5: { fontWeight: 600, fontSize: '1.0625rem', lineHeight: 1.4 },
    h6: { fontWeight: 600, fontSize: '0.9375rem', lineHeight: 1.4 },
    subtitle1: { fontSize: '0.9375rem' },
    body1: { fontSize: '0.875rem', lineHeight: 1.5 },
    body2: { fontSize: '0.8125rem', lineHeight: 1.5 },
    caption: { fontSize: '0.75rem' },
    overline: {
      fontSize: '0.6875rem',
      fontWeight: 600,
      letterSpacing: '0.08em',
    },
    button: { textTransform: 'none', fontWeight: 600, fontSize: '0.875rem' },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: { body: { WebkitFontSmoothing: 'antialiased' } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 6, minHeight: 36, paddingInline: 16 },
        sizeSmall: { minHeight: 30, paddingInline: 12, fontSize: '0.8125rem' },
        sizeLarge: { minHeight: 44, paddingInline: 22, fontSize: '0.9375rem' },
      },
    },
    MuiIconButton: { styleOverrides: { root: { borderRadius: 6 } } },
    MuiCard: {
      defaultProps: { variant: 'outlined' },
      styleOverrides: { root: { borderColor: BORDER } },
    },
    MuiPaper: { styleOverrides: { outlined: { borderColor: BORDER } } },
    MuiTextField: { defaultProps: { size: 'small', fullWidth: true } },
    MuiSelect: { defaultProps: { size: 'small' } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { backgroundColor: '#fff', fontSize: '0.875rem' },
        notchedOutline: { borderColor: '#D3D9DE' },
      },
    },
    MuiInputLabel: { styleOverrides: { root: { fontSize: '0.875rem' } } },
    MuiMenuItem: {
      styleOverrides: { root: { fontSize: '0.875rem', minHeight: 36 } },
    },
    MuiChip: {
      defaultProps: { size: 'small' },
      styleOverrides: { root: { fontWeight: 600, borderRadius: 4 } },
    },
    MuiAlert: {
      styleOverrides: { root: { borderRadius: 8, fontSize: '0.875rem' } },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          fontSize: '0.8125rem',
          borderColor: BORDER,
          padding: '10px 12px',
        },
        head: {
          fontWeight: 600,
          color: TEXT_MUTED,
          backgroundColor: '#FAFBFB',
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: { textTransform: 'none', fontWeight: 600, minHeight: 44 },
      },
    },
    MuiTabs: { styleOverrides: { root: { minHeight: 44 } } },
    MuiDialogTitle: {
      styleOverrides: { root: { fontWeight: 700, fontSize: '1.125rem' } },
    },
    MuiTooltip: { styleOverrides: { tooltip: { fontSize: '0.75rem' } } },
    MuiBreadcrumbs: { styleOverrides: { root: { fontSize: '0.8125rem' } } },
    MuiLink: {
      defaultProps: {
        underline: 'hover',
        component: LinkBehavior,
      } as LinkProps,
    },
    MuiButtonBase: { defaultProps: { LinkComponent: LinkBehavior } },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          '&.active, &.Mui-selected': {
            backgroundColor: alpha(BRAND, 0.08),
            color: BRAND,
            '& .MuiListItemIcon-root': { color: BRAND },
          },
        },
      },
    },
    MuiListItemText: { styleOverrides: { primary: { fontSize: '0.875rem' } } },
  },
});
