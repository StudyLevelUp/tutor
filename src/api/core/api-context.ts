'use client';

import { createContext, useContext } from 'react';
import type { ApiClient } from './http-client';
import type { AuthResponseDto, MeResponseDto } from './generated/schema';
import type { SessionManager } from './session';

export type AuthStatus = 'restoring' | 'authenticated' | 'anonymous';

export interface ApiContextValue {
  api: ApiClient;
  session: SessionManager;
  status: AuthStatus;
  user: MeResponseDto | null;
  signIn: (auth: AuthResponseDto) => void;
  signOut: () => Promise<void>;
  /** Replace the signed-in user's cached details (after a profile edit). */
  updateUser: (user: MeResponseDto) => void;
  /** End the session locally, without calling logout (account deleted, logged out everywhere). */
  endSession: () => void;
}

export const ApiContext = createContext<ApiContextValue | null>(null);

function useApiContext(): ApiContextValue {
  const context = useContext(ApiContext);
  if (!context) throw new Error('useApi/useAuth must be used inside <ApiProvider>');
  return context;
}

/**
 * The raw typed client (openapi-fetch). Components should not call it
 * directly: use the domain hooks instead (useCoursesApi(), useQuizzesApi()...).
 */
export function useApi(): ApiClient {
  return useApiContext().api;
}

/** Session state and actions: status, user, signIn, signOut, updateUser, endSession. */
export function useAuth(): Omit<ApiContextValue, 'api' | 'session'> {
  const { status, user, signIn, signOut, updateUser, endSession } = useApiContext();
  return { status, user, signIn, signOut, updateUser, endSession };
}
