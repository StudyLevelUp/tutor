'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import type { MessageResponseDto } from '../core/common.dto';
import type {
  AcceptInviteDto,
  AuthResponseDto,
  ChangePasswordDto,
  DeleteAccountDto,
  EmailLoginDto,
  ForgotPasswordDto,
} from './auth.dto';
import type { LogoutApp, ResetPasswordInput } from './auth.types';

/** Sign-in, invitations, passwords and the account (/api/v1/auth/*). */
export function createAuthApi(api: ApiClient) {
  return {
    /** T-AUTH-02: email and password. */
    async login(body: EmailLoginDto): Promise<AuthResponseDto> {
      return unwrap(await api.POST('/api/v1/auth/tutor/login', { body }));
    },

    /** T-AUTH-01: the link from the invitation email; signs the tutor in. */
    async acceptInvite(body: AcceptInviteDto): Promise<AuthResponseDto> {
      return unwrap(await api.POST('/api/v1/auth/tutor/accept-invite', { body }));
    },

    /** Ends this device's session (the refresh cookie of `app`). */
    async logout(app: LogoutApp): Promise<MessageResponseDto> {
      return unwrap(await api.POST('/api/v1/auth/logout', { headers: { 'X-App': app }, body: {} }));
    },

    /** Ends the sessions on every device. */
    async logoutAll(): Promise<MessageResponseDto> {
      return unwrap(await api.POST('/api/v1/auth/logout-all'));
    },

    async forgotPassword(body: ForgotPasswordDto): Promise<MessageResponseDto> {
      return unwrap(await api.POST('/api/v1/auth/forgot-password', { body }));
    },

    async resetPassword(body: ResetPasswordInput): Promise<MessageResponseDto> {
      return unwrap(await api.POST('/api/v1/auth/reset-password', { body }));
    },

    async changePassword(body: ChangePasswordDto): Promise<MessageResponseDto> {
      return unwrap(await api.PATCH('/api/v1/auth/change-password', { body }));
    },

    async deleteAccount(body: DeleteAccountDto): Promise<MessageResponseDto> {
      return unwrap(await api.DELETE('/api/v1/auth/account', { body }));
    },
  };
}

export type AuthApi = ReturnType<typeof createAuthApi>;

/** The auth calls, bound to the signed-in session's client. */
export function useAuthApi(): AuthApi {
  const api = useApi();
  return useMemo(() => createAuthApi(api), [api]);
}
