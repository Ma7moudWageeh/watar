import React, { createContext, useState, useEffect } from 'react';

export const AuthContext = createContext(null);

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
    // Check if user is stored in sessionStorage
    const storedUser = sessionStorage.getItem('gym-pro-user');
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        const normalized = normalizeUserRole(parsed);
        sessionStorage.setItem('gym-pro-user', JSON.stringify(normalized));
        setUser(normalized);
      } catch (e) {
        sessionStorage.removeItem('gym-pro-user');
      }
    }
    setLoading(false);
  }, []);

  const login = (userData) => {
    const normalized = normalizeUserRole(userData);
    sessionStorage.setItem('gym-pro-user', JSON.stringify(normalized));
    setUser(normalized);
  };

  const logout = () => {
    sessionStorage.removeItem('gym-pro-user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
