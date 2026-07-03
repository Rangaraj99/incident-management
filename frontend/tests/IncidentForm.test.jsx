import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import IncidentForm from '../src/components/IncidentForm';

describe('IncidentForm', () => {
  test('shows a validation error and does not submit when the title is too short', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<IncidentForm onSubmit={onSubmit} isSubmitting={false} />);

    await user.type(screen.getByLabelText('Title'), 'ab');
    await user.type(screen.getByLabelText('Description'), 'a valid description');
    await user.click(screen.getByRole('button', { name: /create incident/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/at least 3 characters/i);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('shows a validation error when the description is too short', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<IncidentForm onSubmit={onSubmit} isSubmitting={false} />);

    await user.type(screen.getByLabelText('Title'), 'Valid title');
    await user.type(screen.getByLabelText('Description'), 'hi');
    await user.click(screen.getByRole('button', { name: /create incident/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/at least 5 characters/i);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('calls onSubmit with form data when valid, and resets on success', async () => {
    const onSubmit = vi.fn().mockResolvedValue(true);
    const user = userEvent.setup();
    render(<IncidentForm onSubmit={onSubmit} isSubmitting={false} />);

    await user.type(screen.getByLabelText('Title'), 'Server down');
    await user.type(screen.getByLabelText('Description'), 'Prod returning 500s');
    await user.selectOptions(screen.getByLabelText('Severity'), 'high');
    await user.click(screen.getByRole('button', { name: /create incident/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: 'Server down',
      description: 'Prod returning 500s',
      severity: 'high',
    });
    expect(await screen.findByLabelText('Title')).toHaveValue('');
  });

  test('surfaces a server-side submit error', () => {
    render(<IncidentForm onSubmit={vi.fn()} isSubmitting={false} submitError="Failed to create incident." />);
    expect(screen.getByRole('alert')).toHaveTextContent('Failed to create incident.');
  });
});
