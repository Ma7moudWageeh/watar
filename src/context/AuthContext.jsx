import React, { createContext, useState, useEffect } from 'react';

export const AuthContext = createContext(null);

const SESSION_KEY = 'watar-user';
const LEGACY_SESSION_KEY = 'gym-pro-user';

export const normalizeUserRole = (userData) => {
  if (!userData) return null;
  const isPrimaryOwner = Number(userData.id) === 1 || (!userData.id && (userData.username?.toLowerCase() === 'admin' || userData.username?.toLowerCase() === 'owner'));
  const rawRole = (userData.role || '').toLowerCase();
  const normalizedRole = (isPrimaryOwner && (rawRole === 'owner' || rawRole === 'admin')) ? 'owner' : 'reception';
  return { ...userData, role: normalizedRole };
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = sessionStorage.getItem(SESSION_KEY) || sessionStorage.getItem(LEGACY_SESSION_KEY);
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        const normalized = normalizeUserRole(parsed);
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(normalized));
        sessionStorage.removeItem(LEGACY_SESSION_KEY);
        setUser(normalized);
      } catch {
        sessionStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(LEGACY_SESSION_KEY);
      }
    }
    setLoading(false);
  }, []);

  const login = (userData) => {
    const normalized = normalizeUserRole(userData);
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(normalized));
    sessionStorage.removeItem(LEGACY_SESSION_KEY);
    setUser(normalized);
  };

  const logout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(LEGACY_SESSION_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
