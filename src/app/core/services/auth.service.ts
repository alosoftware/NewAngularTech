import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { LoginResponse, LoginSuccessResponse, Preferences, SecondFactorChallenge, ShellData, VersionsPayload } from '../models/portal.models';
import { ApiService } from './api.service';
import { menuUrlToRoute, routeAllowedByMenu } from '../utils/menu-routing.util';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly tokenKey = 'newtech.portal.token';
  private readonly passwordChangeKey = 'newtech.portal.mustChangePassword';
  private readonly tokenState = signal<string | null>(this.readStoredToken());
  private readonly shellState = signal<ShellData | null>(null);
  private readonly passwordChangeState = signal(localStorage.getItem(this.passwordChangeKey) === 'true');

  readonly token = computed(() => this.tokenState());
  readonly shell = computed(() => this.shellState());
  readonly isAuthenticated = computed(() => !!this.tokenState());
  readonly mustChangePassword = computed(() => this.passwordChangeState());

  hasToken(): boolean {
    return !!this.tokenState();
  }

  ensureShell(): Observable<ShellData | null> {
    const shell = this.shellState();
    if (shell) {
      return of(shell);
    }
    return this.restoreSession();
  }

  hasRouteAccess(routePath: string): boolean {
    const shell = this.shellState();
    if (!shell) {
      return false;
    }
    return routeAllowedByMenu(shell.menu, routePath);
  }

  firstAuthorizedRoute(): string {
    const shell = this.shellState();
    if (!shell) {
      return '/dashboard';
    }
    return shell.menu
      .map((item) => menuUrlToRoute(item.url, ''))
      .find((route) => !!route) || '/dashboard';
  }

  requireToken(): string {
    const token = this.tokenState();
    if (!token) {
      throw new Error('Sessione non disponibile.');
    }
    return token;
  }

  login(login: string, password: string): Observable<ShellData | SecondFactorChallenge> {
    return this.api.login({ login, password }).pipe(
      map((response) => this.isSecondFactorChallenge(response) ? response : this.applyLogin(response))
    );
  }

  verifySecondFactor(challengeToken: string, code: string): Observable<ShellData> {
    return this.api.verifySecondFactor(challengeToken, code).pipe(
      map((response) => this.applyLogin(response))
    );
  }

  resendSecondFactor(challengeToken: string): Observable<SecondFactorChallenge> {
    return this.api.resendSecondFactor(challengeToken);
  }

  restoreSession(): Observable<ShellData | null> {
    const token = this.tokenState();
    if (!token) {
      return of(null);
    }
    return this.api.session(token).pipe(
      tap((shell) => {
        this.shellState.set(shell);
        this.setMustChangePassword(!!shell.mustChangePassword);
      }),
      catchError(() => {
        this.clearSession();
        return of(null);
      })
    );
  }

  logout(): Observable<void> {
    const token = this.tokenState();
    if (!token) {
      this.clearSession();
      return of(void 0);
    }
    return this.api.logout(token).pipe(
      tap(() => this.clearSession()),
      catchError(() => {
        this.clearSession();
        return of(void 0);
      })
    );
  }

  updatePreferences(preferences: Preferences): void {
    const shell = this.shellState();
    if (!shell) {
      return;
    }
    this.shellState.set({
      ...shell,
      preferences
    });
  }

  updateSystemVersions(systemVersions: VersionsPayload): void {
    const shell = this.shellState();
    if (!shell) {
      return;
    }
    this.shellState.set({
      ...shell,
      systemVersions
    });
  }

  completePasswordChange(token: string, shell: ShellData): void {
    this.tokenState.set(token);
    localStorage.setItem(this.tokenKey, token);
    this.shellState.set(shell);
    this.setMustChangePassword(false);
  }

  replaceToken(token: string): void {
    this.tokenState.set(token);
    localStorage.setItem(this.tokenKey, token);
  }

  private isSecondFactorChallenge(response: LoginResponse): response is SecondFactorChallenge {
    return 'requiresSecondFactor' in response && response.requiresSecondFactor === true;
  }

  private applyLogin(response: LoginSuccessResponse): ShellData {
    const shell: ShellData = {
      user: response.user,
      preferences: response.preferences,
      settings: response.settings,
      systemVersions: response.systemVersions,
      menuSections: response.menuSections,
      menu: response.menu
    };
    this.tokenState.set(response.token);
    localStorage.setItem(this.tokenKey, response.token);
    this.shellState.set(shell);
    this.setMustChangePassword(!!response.mustChangePassword);
    return shell;
  }

  private setMustChangePassword(required: boolean): void {
    this.passwordChangeState.set(required);
    if (required) {
      localStorage.setItem(this.passwordChangeKey, 'true');
    } else {
      localStorage.removeItem(this.passwordChangeKey);
    }
  }

  private clearSession(): void {
    this.tokenState.set(null);
    this.shellState.set(null);
    localStorage.removeItem(this.tokenKey);
    this.setMustChangePassword(false);
  }

  private readStoredToken(): string | null {
    const token = localStorage.getItem(this.tokenKey);
    if (!token || token === 'undefined' || token === 'null') {
      localStorage.removeItem(this.tokenKey);
      return null;
    }
    return token;
  }
}
