import { useState, useCallback, useEffect } from 'react';
import api from '../lib/api-client';

interface User {
  id: string;
  email: string;
  name: string | null;
  role: string;
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({
    user: null,
    isLoading: true,
    isAuthenticated: false,
  });

  // Check auth on mount
  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!token) {
      setState({ user: null, isLoading: false, isAuthenticated: false });
      return;
    }

    api
      .get('/auth/me')
      .then((res) => {
        setState({ user: res.data.user, isLoading: false, isAuthenticated: true });
      })
      .catch(() => {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_refresh_token');
        setState({ user: null, isLoading: false, isAuthenticated: false });
      });
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('auth_token', res.data.token);
    localStorage.setItem('auth_refresh_token', res.data.refreshToken);
    setState({ user: res.data.user, isLoading: false, isAuthenticated: true });
    return res.data.user;
  }, []);

  const register = useCallback(async (email: string, password: string, name?: string) => {
    const res = await api.post('/auth/register', { email, password, name });
    localStorage.setItem('auth_token', res.data.token);
    localStorage.setItem('auth_refresh_token', res.data.refreshToken);
    setState({ user: res.data.user, isLoading: false, isAuthenticated: true });
    return res.data.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_refresh_token');
    localStorage.removeItem('current_project_id');
    setState({ user: null, isLoading: false, isAuthenticated: false });
  }, []);

  return { ...state, login, register, logout };
}
