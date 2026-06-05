import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App';

describe('App', () => {
  it('renders the set up and schedules tabs', () => {
    render(<App />);
    expect(screen.getByRole('tab', { name: /set up/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /schedules/i })).toBeInTheDocument();
  });
});
