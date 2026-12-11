import { createTheme, type MantineColorsTuple } from '@mantine/core';

// The accent as a ten-step Mantine scale. Step 7 is the light-mode accent and step 3 the
// dark-mode one, matching --accent in styles/tokens.css.
const plum: MantineColorsTuple = [
  '#f6f0fa',
  '#e9ddf1',
  '#d6c0e6',
  '#c7a6de',
  '#ab7fcb',
  '#9968bf',
  '#8256a8',
  '#6d4b8d',
  '#583c73',
  '#432d58',
];

const font = "'Figtree Variable', system-ui, -apple-system, 'Segoe UI', sans-serif";

export const theme = createTheme({
  fontFamily: font,
  headings: { fontFamily: font, fontWeight: '650' },
  colors: { plum },
  primaryColor: 'plum',
  primaryShade: { light: 7, dark: 3 },
  // Picks dark text on the pale dark-mode accent so filled buttons stay readable.
  autoContrast: true,
  defaultRadius: 'md',
  cursorType: 'pointer',
});
