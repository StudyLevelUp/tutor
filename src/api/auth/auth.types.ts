import type { AppKind } from '../core/session';
import type { MeResponseDto, ResetPasswordDto } from './auth.dto';

/** The role of a signed-in account (TUTOR in this app). */
export type UserRole = MeResponseDto['role'];

/** The app whose refresh cookie a logout ends (sent as the X-App header). */
export type LogoutApp = AppKind;

/**
 * A password reset is confirmed either with the emailed link's token or with
 * the SMS code sent to a mobile number.
 */
export type ResetPasswordInput = ResetPasswordDto;
