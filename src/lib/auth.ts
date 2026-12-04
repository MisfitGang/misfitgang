import { createAuthClient } from 'better-auth/react';
import { expoClient } from '@better-auth/expo/client';
import { oauthPopupClient } from 'better-auth/client/plugins';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// The auth and api rows of the project's backend. Here and not in app.json: anything
// under `expo.extra` is a native input and would cost the app a full native build.
export const AUTH_URL = 'https://auth-b3c1c7f4-07f8-47bc-aeed-83c94d212f51-dev.api-dev.newlyapp.com';
export const API_URL = 'https://api-b3c1c7f4-07f8-47bc-aeed-83c94d212f51-dev.api-dev.newlyapp.com';

export const BEARER_TOKEN_KEY = 'expobase_bearer_token';
export const SESSION_TOKEN_KEY = 'expobase_session_token';

// SecureStore can refuse to store anything at all: an iOS build installed without the
// keychain entitlement throws on every write. Degrade to memory so signing in keeps
// working instead of red-boxing; the session then lasts as long as the app is running.
const memoryStore = new Map<string, string>();

const nativeStorage = {
  getItem: (key: string): string | null => {
    try {
      const value = SecureStore.getItem(key);
      if (value != null) return value;
    } catch {
      // No keychain here.
    }
    return memoryStore.get(key) ?? null;
  },
  getItemAsync: async (key: string): Promise<string | null> => nativeStorage.getItem(key),
  setItem: (key: string, value: string): void => {
    try {
      SecureStore.setItem(key, value);
      memoryStore.delete(key);
    } catch {
      memoryStore.set(key, value);
    }
  },
  setItemAsync: async (key: string, value: string): Promise<void> => nativeStorage.setItem(key, value),
  deleteItem: async (key: string) => {
    memoryStore.delete(key);
    try {
      await SecureStore.deleteItemAsync(key);
    } catch {
      // Nothing stored.
    }
  },
};

const webStorage = {
  getItem: (key: string): string | null => localStorage.getItem(key),
  getItemAsync: async (key: string): Promise<string | null> => localStorage.getItem(key),
  setItem: (key: string, value: string): void => localStorage.setItem(key, value),
  setItemAsync: async (key: string, value: string): Promise<void> => localStorage.setItem(key, value),
  deleteItem: async (key: string) => localStorage.removeItem(key),
};

export const tokenStorage = Platform.OS === 'web' ? webStorage : nativeStorage;

// The Google/Apple web flow finishes in a popup that posts the session token back.
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  const authOrigin = new URL(AUTH_URL).origin;
  window.addEventListener('message', (event) => {
    if (event.origin !== authOrigin || event.data?.type !== 'better-auth:oauth-popup') return;
    if (typeof event.data.token === 'string' && event.data.token) {
      tokenStorage.setItem(SESSION_TOKEN_KEY, event.data.token);
    }
  });
}

export const authClient = createAuthClient({
  baseURL: AUTH_URL,
  plugins: [
    expoClient({
      scheme: 'expobase',
      storagePrefix: 'expobase',
      storage: tokenStorage,
    }),
    oauthPopupClient(),
  ],
  fetchOptions: {
    // The jwt plugin attaches the JWT the api-service verifies to every session-returning
    // response as `set-auth-jwt`. The session id in `session.data.session.token` is not a
    // JWT and would 401 every api call.
    onSuccess: async (ctx: { response: Response }) => {
      const jwt = ctx.response.headers.get('set-auth-jwt');
      if (jwt) await setBearerToken(jwt);

      const sessionToken = ctx.response.headers.get('set-auth-token');
      if (sessionToken && Platform.OS === 'web') {
        tokenStorage.setItem(SESSION_TOKEN_KEY, sessionToken);
      }
    },
    ...(Platform.OS === 'web' && {
      credentials: 'include' as const,
      auth: {
        type: 'Bearer' as const,
        token: () => tokenStorage.getItem(SESSION_TOKEN_KEY) || '',
      },
    }),
  },
});

export async function setBearerToken(token: string) {
  tokenStorage.setItem(BEARER_TOKEN_KEY, token);
}

export async function clearAuthTokens() {
  await tokenStorage.deleteItem(BEARER_TOKEN_KEY);
  await tokenStorage.deleteItem(SESSION_TOKEN_KEY);
}

/** The bearer the api-service accepts, or null when nobody is signed in. */
export async function getBearerToken(): Promise<string | null> {
  try {
    return await tokenStorage.getItem(BEARER_TOKEN_KEY);
  } catch {
    return null;
  }
}
