import { authUrl } from './auth-url';
import type { AuthResponseDto, MeResponseDto } from './generated/schema';

/**
 * Which web app is calling: the API keeps one refresh cookie per app (X-App
 * header). The values are the API's own names; `backoffice` is the Admin App.
 */
export type AppKind = 'student' | 'tutor' | 'backoffice';

export const APP_ROLE: Record<AppKind, MeResponseDto['role']> = {
  student: 'STUDENT',
  tutor: 'TUTOR',
  backoffice: 'ADMIN',
};

export interface SessionSnapshot {
  accessToken: string | null;
  user: MeResponseDto | null;
}

type Listener = (snapshot: SessionSnapshot) => void;

/** Retries of a refresh that failed for a temporary reason: after 1 s, then 3 s. */
const DEFAULT_RETRY_DELAYS = [1000, 3000];

/** Where the "this browser had a session" hint is kept (localStorage in browsers). */
export type HintStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function defaultHintStorage(): HintStorage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    // Storage disabled (some private modes): always try the refresh instead.
    return null;
  }
}

/**
 * The signed-in session of one app.
 *
 * - The access token lives in memory only (never localStorage or a readable
 *   cookie). The refresh token is an httpOnly cookie the browser sends to
 *   /api/v1/auth/* on its own.
 * - `refresh()` is single-flight: parallel callers (several requests that got
 *   401 together) share one POST /auth/refresh.
 * - A non-secret hint in localStorage remembers that this browser had a
 *   session, so `restore()` skips the refresh call (and its 401) for visitors.
 */
export class SessionManager {
  private snapshot: SessionSnapshot = { accessToken: null, user: null };
  private inFlight: Promise<boolean> | null = null;
  private readonly listeners = new Set<Listener>();

  constructor(
    private readonly options: {
      apiUrl: string;
      app: AppKind;
      fetch?: typeof fetch;
      /** null disables the hint (every restore calls the API). */
      hintStorage?: HintStorage | null;
      /** Waits before retrying a refresh that failed for a temporary reason (network, 429, 5xx). */
      retryDelays?: number[];
    },
  ) {
    this.hintStorage =
      options.hintStorage === undefined ? defaultHintStorage() : options.hintStorage;
  }

  private readonly hintStorage: HintStorage | null;

  private get hintKey(): string {
    return `elearner.session.${this.options.app}`;
  }

  /** True unless this browser is known to have no session (see the class comment). */
  private mayHaveSession(): boolean {
    if (!this.hintStorage) return true;
    try {
      return this.hintStorage.getItem(this.hintKey) === '1';
    } catch {
      return true;
    }
  }

  private writeHint(signedIn: boolean): void {
    try {
      if (signedIn) this.hintStorage?.setItem(this.hintKey, '1');
      else this.hintStorage?.removeItem(this.hintKey);
    } catch {
      // Storage full or disabled: the hint is only an optimisation.
    }
  }

  /** On app start: restore the session from the refresh cookie, if there may be one. */
  restore(): Promise<boolean> {
    return this.mayHaveSession() ? this.refresh() : Promise.resolve(false);
  }

  get app(): AppKind {
    return this.options.app;
  }

  get accessToken(): string | null {
    return this.snapshot.accessToken;
  }

  get user(): MeResponseDto | null {
    return this.snapshot.user;
  }

  getSnapshot = (): SessionSnapshot => this.snapshot;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Stores the result of a login, registration, invite acceptance or refresh. */
  setFromAuthResponse(auth: AuthResponseDto): void {
    this.update({ accessToken: auth.accessToken, user: auth.user });
  }

  setUser(user: MeResponseDto): void {
    this.update({ ...this.snapshot, user });
  }

  clear(): void {
    this.update({ accessToken: null, user: null });
  }

  /**
   * Gets a new access token with the refresh cookie. Resolves true on
   * success. Resolves false with a cleared session only when the API rejects
   * the refresh token (401/403). A temporary failure (offline, 429, 5xx, e.g.
   * a busy or restarting API) is retried a few times and then resolves false
   * with the session left as it was, so a hiccup never signs the user out.
   */
  refresh(): Promise<boolean> {
    this.inFlight ??= this.doRefresh().finally(() => {
      this.inFlight = null;
    });
    return this.inFlight;
  }

  private async doRefresh(): Promise<boolean> {
    const delays = this.options.retryDelays ?? DEFAULT_RETRY_DELAYS;
    for (let attempt = 0; ; attempt += 1) {
      const outcome = await this.tryRefresh();
      if (outcome !== 'retry') return outcome === 'ok';
      const delay = delays[attempt];
      if (delay === undefined) return false;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  private async tryRefresh(): Promise<'ok' | 'rejected' | 'retry'> {
    const doFetch = this.options.fetch ?? globalThis.fetch.bind(globalThis);
    let res: Response;
    try {
      res = await doFetch(authUrl(`${this.options.apiUrl}/api/v1/auth/refresh`), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-App': this.options.app },
        body: '{}',
      });
    } catch {
      // Offline or the API is unreachable: keep the current state.
      return 'retry';
    }
    if (res.status === 401 || res.status === 403) {
      this.clear();
      this.writeHint(false);
      return 'rejected';
    }
    if (!res.ok) return 'retry';
    let auth: AuthResponseDto;
    try {
      auth = (await res.json()) as AuthResponseDto;
    } catch {
      return 'retry';
    }
    if (auth.user.role !== APP_ROLE[this.options.app]) {
      this.clear();
      this.writeHint(false);
      return 'rejected';
    }
    this.setFromAuthResponse(auth);
    return 'ok';
  }

  private update(next: SessionSnapshot): void {
    if ((next.accessToken === null) !== (this.snapshot.accessToken === null)) {
      this.writeHint(next.accessToken !== null);
    }
    this.snapshot = next;
    for (const listener of this.listeners) listener(next);
  }
}
