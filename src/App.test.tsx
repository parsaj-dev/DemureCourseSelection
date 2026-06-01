import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App';

describe('App', () => {
  it('renders the config and calendar tabs', () => {
    render(<App />);
    expect(screen.getByRole('tab', { name: /config view/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /calendar view/i })).toBeInTheDocument();
  });
});
