import React, { createContext, useEffect, useState } from 'react';
import { createGuest, refresh, upgradeAccount } from '../services/authService';
import { deleteToken, getToken, saveToken } from '../utils/secureStorage';

interface AuthContextProps {
  accessToken: string | null;
  refreshAccess: () => Promise<void>;
  upgrade: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextProps>({
  accessToken: null,
  refreshAccess: async () => {},
  upgrade: async () => {},
  logout: async () => {},
});

export const AuthProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [accessToken, setAccessToken] = useState<string | null>(null);

  const bootstrap = async () => {
    const token = await getToken('accessToken');
    if (!token) {
      const res = await createGuest();
      await saveToken('accessToken', res.accessToken);
      await saveToken('refreshToken', res.refreshToken);
      setAccessToken(res.accessToken);
    } else {
      setAccessToken(token);
    }
  };

  useEffect(() => {
    bootstrap();
  }, []);

  const refreshAccess = async () => {
    const rt = await getToken('refreshToken');
    if (!rt) return;
    const res = await refresh(rt);
    await saveToken('accessToken', res.accessToken);
    await saveToken('refreshToken', res.refreshToken);
    setAccessToken(res.accessToken);
  };

  const upgrade = async (email: string, password: string) => {
    if (!accessToken) return;
    await upgradeAccount(accessToken, { email, password });
    await refreshAccess();
  };

  const logout = async () => {
    await deleteToken('accessToken');
    await deleteToken('refreshToken');
    setAccessToken(null);
  };

  return (
    <AuthContext.Provider value={{ accessToken, refreshAccess, upgrade, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

