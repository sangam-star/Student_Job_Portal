import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchMe = useCallback(async () => {
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.data.user);
      return res.data.data.user;
    } catch (_) {
      setUser(null);
      sessionStorage.removeItem('ssjp_token');
      sessionStorage.removeItem('ssjp_csrf');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  const login = async (credentials) => {
    const res = await api.post('/auth/login', credentials);
    const { user: loggedInUser, token, csrfToken } = res.data.data;
    if (token) sessionStorage.setItem('ssjp_token', token);
    if (csrfToken) sessionStorage.setItem('ssjp_csrf', csrfToken);
    setUser(loggedInUser);
    return loggedInUser;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    const { user: createdUser, token, csrfToken } = res.data.data;
    if (token) sessionStorage.setItem('ssjp_token', token);
    if (csrfToken) sessionStorage.setItem('ssjp_csrf', csrfToken);
    setUser(createdUser);
    return createdUser;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      sessionStorage.removeItem('ssjp_token');
      sessionStorage.removeItem('ssjp_csrf');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, refreshUser: fetchMe, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
