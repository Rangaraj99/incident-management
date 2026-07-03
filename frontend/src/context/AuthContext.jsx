import { createContext, useContext, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as authApi from '../api/authApi';
import { TOKEN_STORAGE_KEY } from '../api/client';

const AuthContext = createContext(null);
const ME_QUERY_KEY = ['me'];

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const queryClient = useQueryClient();

  const setToken = (nextToken) => {
    if (nextToken) {
      localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
    setTokenState(nextToken);
  };

  const meQuery = useQuery({
    queryKey: ME_QUERY_KEY,
    queryFn: async () => {
      try {
        return await authApi.getMe();
      } catch (err) {
        // The stored token is stale/invalid (expired, tampered, revoked) - drop it
        // so the app falls back to the logged-out state instead of retrying forever.
        setToken(null);
        throw err;
      }
    },
    enabled: Boolean(token),
    retry: false,
  });

  const applySession = ({ user, token: nextToken }) => {
    setToken(nextToken);
    queryClient.setQueryData(ME_QUERY_KEY, user);
  };

  const login = async (email, password) => {
    applySession(await authApi.login(email, password));
  };

  const signup = async (name, email, password) => {
    applySession(await authApi.signup(name, email, password));
  };

  const logout = () => {
    setToken(null);
    queryClient.removeQueries({ queryKey: ME_QUERY_KEY });
    authApi.logout().catch(() => {});
  };

  const user = token ? meQuery.data : undefined;

  const value = {
    user,
    isLoading: Boolean(token) && meQuery.isPending,
    isAuthenticated: Boolean(user),
    login,
    signup,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
