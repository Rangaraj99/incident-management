import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import * as authApi from '../src/api/authApi';
import { TOKEN_STORAGE_KEY } from '../src/api/client';

vi.mock('../src/api/authApi');

function TestConsumer() {
  const { user, isAuthenticated, login, logout } = useAuth();
  return (
    <div>
      <span>{isAuthenticated ? 'authenticated' : 'anonymous'}</span>
      <span>{user?.name}</span>
      <button onClick={() => login('ada@example.com', 'password123')}>login</button>
      <button onClick={logout}>logout</button>
    </div>
  );
}

function renderWithProviders() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider><TestConsumer /></AuthProvider>
    </QueryClientProvider>,
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  test('login persists the token to localStorage and hydrates the user', async () => {
    authApi.login.mockResolvedValue({ user: { id: 1, name: 'Ada Lovelace' }, token: 'test-token' });
    authApi.getMe.mockResolvedValue({ id: 1, name: 'Ada Lovelace' });
    const user = userEvent.setup();
    renderWithProviders();

    expect(screen.getByText('anonymous')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'login' }));

    expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.getByText('authenticated')).toBeInTheDocument();
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('test-token');
  });

  test('logout clears the token and the user', async () => {
    authApi.login.mockResolvedValue({ user: { id: 1, name: 'Ada Lovelace' }, token: 'test-token' });
    authApi.getMe.mockResolvedValue({ id: 1, name: 'Ada Lovelace' });
    authApi.logout.mockResolvedValue(undefined);
    const user = userEvent.setup();
    renderWithProviders();

    await user.click(screen.getByRole('button', { name: 'login' }));
    await screen.findByText('authenticated');

    await user.click(screen.getByRole('button', { name: 'logout' }));

    await waitFor(() => expect(screen.getByText('anonymous')).toBeInTheDocument());
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });
});
