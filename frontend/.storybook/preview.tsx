import '@fontsource-variable/inter';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { definePreview } from '@storybook/react-vite';
import addonA11y from '@storybook/addon-a11y';
import addonDocs from '@storybook/addon-docs';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router';
import { makeStore } from '../src/store';
import { theme } from '../src/theme';

const preview = definePreview({
  addons: [addonA11y(), addonDocs()],
  decorators: [
    (Story) => (
      <Provider store={makeStore()}>
        <MemoryRouter>
          <ThemeProvider theme={theme}>
            <CssBaseline />
            <Story />
          </ThemeProvider>
        </MemoryRouter>
      </Provider>
    ),
  ],
  parameters: {
    layout: 'padded',
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
});

export default preview;
