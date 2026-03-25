// Провайдер авторизации: keycloak-js (OIDC/PKCE), токен для заголовка Authorization в REST.
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { keycloak, initKeycloakOnce } from './keycloakClient';

type AuthState = {
  ready: boolean;
  authenticated: boolean;
  username?: string;
  token?: string;
  login: () => void;
  logout: () => void;
  updateToken: (minValiditySeconds?: number) => Promise<boolean>;
};

const AuthContext = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [token, setToken] = useState<string | undefined>(undefined);
  const [username, setUsername] = useState<string | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const auth = await initKeycloakOnce();

        if (cancelled) return;
        setAuthenticated(Boolean(auth));
        setToken(keycloak.token);
        setUsername(keycloak.tokenParsed?.preferred_username);

        keycloak.onAuthSuccess = () => {
          setAuthenticated(true);
          setToken(keycloak.token);
          setUsername(keycloak.tokenParsed?.preferred_username);
        };
        keycloak.onAuthLogout = () => {
          setAuthenticated(false);
          setToken(undefined);
          setUsername(undefined);
        };
        keycloak.onTokenExpired = async () => {
          try {
            const refreshed = await keycloak.updateToken(30);
            if (refreshed) setToken(keycloak.token);
          } catch {
            setAuthenticated(false);
            setToken(undefined);
            setUsername(undefined);
          }
        };
      } catch (e) {
        console.warn('Keycloak init:', e);
      } finally {
        if (!cancelled) setReady(true);
      }
    }

    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<AuthState>(() => {
    return {
      ready,
      authenticated,
      username,
      token,
      login: () => {
        keycloak.login();
      },
      logout: () => {
        keycloak.logout({ redirectUri: window.location.origin });
      },
      updateToken: async (minValiditySeconds = 30) => {
        const refreshed = await keycloak.updateToken(minValiditySeconds);
        setToken(keycloak.token);
        return refreshed;
      },
    };
  }, [ready, authenticated, username, token]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
