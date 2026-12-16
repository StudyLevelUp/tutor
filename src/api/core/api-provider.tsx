'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { createAuthApi } from '../auth/auth.api';
import { ApiContext, type ApiContextValue, type AuthStatus } from './api-context';
import { ApiError, NetworkError } from './errors';
import type { AuthResponseDto, MeResponseDto } from './generated/schema';
import { createApiClient } from './http-client';
import { SessionManager, type AppKind, type SessionSnapshot } from './session';

/** Signed out on the server. One constant object: React requires a cached snapshot. */
const SERVER_SNAPSHOT: SessionSnapshot = { accessToken: null, user: null };
const getServerSnapshot = (): SessionSnapshot => SERVER_SNAPSHOT;

function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: false,
        // Retry network trouble (slow mobile data); never retry 4xx answers.
        retry: (failureCount, error) => {
          if (error instanceof ApiError && error.status < 500) return false;
          return failureCount < 2 && (error instanceof NetworkError || error instanceof ApiError);
        },
      },
      mutations: { retry: false },
    },
  });
}

/**
 * Provides the typed API client, the session and TanStack Query to the app.
 * On mount it restores the session from the refresh cookie (S-AUTH-05);
 * until that finishes `status` is 'restoring'.
 */
export function ApiProvider({
  apiUrl,
  app,
  onSessionLost,
  children,
}: {
  apiUrl: string;
  app: AppKind;
  /** Called when a signed-in user's session can no longer be refreshed. */
  onSessionLost?: () => void;
  children: ReactNode;
}) {
  const [queryClient] = useState(createQueryClient);
  const [session] = useState(() => new SessionManager({ apiUrl, app }));
  const [restored, setRestored] = useState(false);

  const api = useMemo(
    () =>
      createApiClient({
        apiUrl,
        session,
        onSessionLost: () => {
          queryClient.clear();
          onSessionLost?.();
        },
      }),
    [apiUrl, session, queryClient, onSessionLost],
  );

  const snapshot = useSyncExternalStore(session.subscribe, session.getSnapshot, getServerSnapshot);

  useEffect(() => {
    let cancelled = false;
    void session.restore().finally(() => {
      if (!cancelled) setRestored(true);
    });
    return () => {
      cancelled = true;
    };
  }, [session]);

  const signIn = useCallback(
    (auth: AuthResponseDto) => {
      queryClient.clear();
      session.setFromAuthResponse(auth);
    },
    [queryClient, session],
  );

  const signOut = useCallback(async () => {
    try {
      await createAuthApi(api).logout(app);
    } catch {
      // Offline: the local session still ends; the cookie expires on its own.
    }
    session.clear();
    queryClient.clear();
  }, [api, app, queryClient, session]);

  const updateUser = useCallback(
    (user: MeResponseDto) => {
      session.setUser(user);
    },
    [session],
  );

  const endSession = useCallback(() => {
    session.clear();
    queryClient.clear();
  }, [queryClient, session]);

  const status: AuthStatus = !restored
    ? 'restoring'
    : snapshot.accessToken
      ? 'authenticated'
      : 'anonymous';

  const value = useMemo<ApiContextValue>(
    () => ({
      api,
      session,
      status,
      user: snapshot.user,
      signIn,
      signOut,
      updateUser,
      endSession,
    }),
    [api, session, status, snapshot.user, signIn, signOut, updateUser, endSession],
  );

  return (
    <ApiContext value={value}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ApiContext>
  );
}
