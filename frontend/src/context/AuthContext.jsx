import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import apiClient, { setUnauthorizedHandler } from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('subwatch_user');
    try {
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('subwatch_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('subwatch_token')));

  const logout = useCallback(() => {
    localStorage.removeItem('subwatch_token');
    localStorage.removeItem('subwatch_user');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
  }, [logout]);

  useEffect(() => {
    const verifySession = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await apiClient.get('/auth/me');
        setUser(res.data.user);
        localStorage.setItem('subwatch_user', JSON.stringify(res.data.user));
      } catch {
        logout();
      } finally {
        setLoading(false);
      }
    };
    verifySession();
  }, [token, logout]);

  const persistAuth = (newToken, newUser) => {
    localStorage.setItem('subwatch_token', newToken);
    localStorage.setItem('subwatch_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const login = async (credentials) => {
    const res = await apiClient.post('/auth/login', credentials);
    persistAuth(res.data.token, res.data.user);
    return res.data.user;
  };

  const register = async (payload) => {
    const res = await apiClient.post('/auth/register', payload);
    persistAuth(res.data.token, res.data.user);
    return res.data.user;
  };

  const updateProfile = async (payload) => {
    const res = await apiClient.put('/auth/profile', payload);
    setUser(res.data.user);
    localStorage.setItem('subwatch_user', JSON.stringify(res.data.user));
    return res.data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        login,
        register,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
