import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import SignupPage from '../src/pages/SignupPage';
import { useAuth } from '../src/context/AuthContext';

vi.mock('../src/context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

function renderSignupPage() {
  return render(
    <MemoryRouter>
      <SignupPage />
    </MemoryRouter>,
  );
}

describe('SignupPage', () => {
  test('shows a validation error and does not submit when the password is too short', async () => {
    const signup = vi.fn();
    useAuth.mockReturnValue({ signup });
    const user = userEvent.setup();
    renderSignupPage();

    await user.type(screen.getByLabelText('Name'), 'Ada Lovelace');
    await user.type(screen.getByLabelText('Email'), 'ada@example.com');
    await user.type(screen.getByLabelText('Password'), 'short');
    await user.click(screen.getByRole('button', { name: /sign up/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/at least 8 characters/i);
    expect(signup).not.toHaveBeenCalled();
  });

  test('calls signup with form data when valid', async () => {
    const signup = vi.fn().mockResolvedValue(undefined);
    useAuth.mockReturnValue({ signup });
    const user = userEvent.setup();
    renderSignupPage();

    await user.type(screen.getByLabelText('Name'), 'Ada Lovelace');
    await user.type(screen.getByLabelText('Email'), 'ada@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: /sign up/i }));

    expect(signup).toHaveBeenCalledWith('Ada Lovelace', 'ada@example.com', 'password123');
  });

  test('surfaces a server-side signup error, e.g. a duplicate email', async () => {
    const signup = vi.fn().mockRejectedValue({
      response: { data: { error: { message: 'An account with this email already exists' } } },
    });
    useAuth.mockReturnValue({ signup });
    const user = userEvent.setup();
    renderSignupPage();

    await user.type(screen.getByLabelText('Name'), 'Ada Lovelace');
    await user.type(screen.getByLabelText('Email'), 'ada@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: /sign up/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('An account with this email already exists');
  });
});
