import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { LoginResponse, Preferences, ShellData, VersionsPayload } from '../models/portal.models';
import { ApiService } from './api.service';
import { menuUrlToRoute, routeAllowedByMenu } from '../utils/menu-routing.util';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly tokenKey = 'newtech.portal.token';
  private readonly tokenState = signal<string | null>(localStorage.getItem(this.tokenKey));
  private readonly shellState = signal<ShellData | null>(null);

  readonly token = computed(() => this.tokenState());
  readonly shell = computed(() => this.shellState());
  readonly isAuthenticated = computed(() => !!this.tokenState());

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

  login(login: string, password: string): Observable<ShellData> {
    return this.api.login({ login, password }).pipe(map((response) => this.applyLogin(response)));
  }

  restoreSession(): Observable<ShellData | null> {
    const token = this.tokenState();
    if (!token) {
      return of(null);
    }
    return this.api.session(token).pipe(
      tap((shell) => this.shellState.set(shell)),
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

  private applyLogin(response: LoginResponse): ShellData {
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
    return shell;
  }

  private clearSession(): void {
    this.tokenState.set(null);
    this.shellState.set(null);
    localStorage.removeItem(this.tokenKey);
  }
}
