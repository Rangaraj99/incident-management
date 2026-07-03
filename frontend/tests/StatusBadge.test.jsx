import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import StatusBadge from '../src/components/StatusBadge';

describe('StatusBadge', () => {
  test('renders human-readable text for the status, not just a color', () => {
    render(<StatusBadge status="in_progress" />);
    expect(screen.getByText('In Progress')).toBeInTheDocument();
  });

  test('falls back to the raw value for an unknown status', () => {
    render(<StatusBadge status="mystery" />);
    expect(screen.getByText('mystery')).toBeInTheDocument();
  });
});
