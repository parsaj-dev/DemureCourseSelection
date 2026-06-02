// The Nord palette (https://www.nordtheme.com), used across the app for a consistent look.
// Centralized here so components and the calendar theming pull from one source.

export const nord = {
  // Polar Night (dark backgrounds)
  night0: '#2e3440',
  night1: '#3b4252',
  night2: '#434c5e',
  night3: '#4c566a',
  // Snow Storm (light backgrounds / text)
  snow0: '#d8dee9',
  snow1: '#e5e9f0',
  snow2: '#eceff4',
  // Frost (blues)
  frost0: '#8fbcbb',
  frost1: '#88c0d0',
  frost2: '#81a1c1',
  frost3: '#5e81ac',
  // Aurora (accents)
  red: '#bf616a',
  orange: '#d08770',
  yellow: '#ebcb8b',
  green: '#a3be8c',
  purple: '#b48ead',
} as const;

// Distinct colors cycled through to tell courses apart on the calendar.
export const courseColors = [nord.purple, nord.green, nord.red, nord.frost1, nord.yellow] as const;
