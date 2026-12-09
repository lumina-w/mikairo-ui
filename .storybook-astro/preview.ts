import '@/styles/fonts.css';
import '@/styles/tokens.css';
import '/.storybook-astro/storybook.css';

const preview = {
  parameters: {
    layout: 'padded',
    a11y: { test: 'error' },
  },
};

export default preview;
