import { describe, test, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import StatusActions from '../src/components/StatusActions';

describe('StatusActions', () => {
  test('renders one action button per allowed transition, not a raw status list', () => {
    render(<StatusActions currentStatus="open" onTransition={vi.fn()} isPending={false} />);
    expect(screen.getByRole('button', { name: 'Start Progress' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close Incident' })).toBeInTheDocument();
  });

  test('shows no actions for a closed (terminal) incident', () => {
    render(<StatusActions currentStatus="closed" onTransition={vi.fn()} isPending={false} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText(/no further status changes/i)).toBeInTheDocument();
  });

  test('clicking an action opens a confirmation dialog instead of applying immediately', async () => {
    const onTransition = vi.fn();
    const user = userEvent.setup();
    render(<StatusActions currentStatus="open" onTransition={onTransition} isPending={false} />);

    await user.click(screen.getByRole('button', { name: 'Start Progress' }));

    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(onTransition).not.toHaveBeenCalled();
  });

  test('canceling the dialog does not call onTransition', async () => {
    const onTransition = vi.fn();
    const user = userEvent.setup();
    render(<StatusActions currentStatus="open" onTransition={onTransition} isPending={false} />);

    await user.click(screen.getByRole('button', { name: 'Start Progress' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onTransition).not.toHaveBeenCalled();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  test('confirming the dialog calls onTransition with the target status', async () => {
    const onTransition = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<StatusActions currentStatus="open" onTransition={onTransition} isPending={false} />);

    await user.click(screen.getByRole('button', { name: 'Start Progress' }));
    const dialog = screen.getByRole('alertdialog');
    await user.click(within(dialog).getByRole('button', { name: 'Start Progress' }));

    expect(onTransition).toHaveBeenCalledWith('in_progress');
  });

  test('the closing transition warns that it is final', async () => {
    const user = userEvent.setup();
    render(<StatusActions currentStatus="open" onTransition={vi.fn()} isPending={false} />);

    await user.click(screen.getByRole('button', { name: 'Close Incident' }));
    expect(screen.getByText(/closing is final/i)).toBeInTheDocument();
  });
});
