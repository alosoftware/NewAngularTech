import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import {
  ApiKeysPayload,
  BackupPayload,
  DashboardData,
  DeadlineItem,
  DeadlinePayload,
  FavoritesPayload,
  HistoryPayload,
  LoginPayload,
  LoginResponse,
  LogsPayload,
  MenusPayload,
  Organization,
  OrganizationsPayload,
  Preferences,
  PortalEnvelope,
  Profile,
  ProfilePayload,
  ProfilesPayload,
  ShellData,
  SmtpSettings,
  TestUiItem,
  TestUiOption,
  TestUiPayload,
  VersionsPayload,
  UserPayload,
  UsersPayload
} from '../models/portal.models';

const PORTAL_API_KEY = '5a5c1133c64470ac5d725031a7ef325b';
const BACKEND_BASE_URL = 'http://localhost:9090/NewTech';
const PORTAL_BASE_URL = `${BACKEND_BASE_URL}/restapi/portal`;

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private readonly http = inject(HttpClient);

  login(payload: LoginPayload): Observable<LoginResponse> {
    return this.post<LoginResponse>('login', { ...payload });
  }

  session(token: string): Observable<ShellData> {
    return this.post<ShellData>('session', { token });
  }

  logout(token: string): Observable<void> {
    return this.post<unknown>('logout', { token }).pipe(map(() => void 0));
  }

  dashboard(token: string): Observable<DashboardData> {
    return this.post<DashboardData>('dashboard', { token });
  }

  organizations(token: string, page: number, pageSize: number, query: string, sortField: string, sortDirection: string): Observable<OrganizationsPayload> {
    return this.post<OrganizationsPayload>('organizations', { token, action: 'list', page, pageSize, query, sortField, sortDirection });
  }

  saveOrganization(token: string, organization: Organization, page: number, pageSize: number, query: string, sortField: string, sortDirection: string): Observable<OrganizationsPayload> {
    return this.post<OrganizationsPayload>('organizations', { token, action: 'save', page, pageSize, query, sortField, sortDirection, ...organization });
  }

  testUi(token: string, page: number, pageSize: number, query: string, sortField: string, sortDirection: string): Observable<TestUiPayload> {
    return this.post<TestUiPayload>('test-ui', { token, action: 'list', page, pageSize, query, sortField, sortDirection });
  }

  saveTestUi(token: string, payload: TestUiItem, page: number, pageSize: number, query: string, sortField: string, sortDirection: string): Observable<TestUiPayload> {
    return this.post<TestUiPayload>('test-ui', { token, action: 'save', page, pageSize, query, sortField, sortDirection, ...payload });
  }

  lookupTestUiUsers(token: string, query: string): Observable<TestUiOption[]> {
    return this.post<TestUiOption[]>('test-ui', { token, action: 'lookupUsers', query });
  }

  users(token: string, page: number, pageSize: number, query: string, sortField: string, sortDirection: string): Observable<UsersPayload> {
    return this.post<UsersPayload>('users', { token, action: 'list', page, pageSize, query, sortField, sortDirection });
  }

  saveUser(token: string, user: UserPayload, page: number, pageSize: number, query: string, sortField: string, sortDirection: string): Observable<UsersPayload> {
    return this.post<UsersPayload>('users', { token, action: 'save', page, pageSize, query, sortField, sortDirection, ...user });
  }

  deadlines(token: string): Observable<DeadlinePayload> {
    return this.post<DeadlinePayload>('deadlines', { token, action: 'list' });
  }

  saveDeadline(token: string, deadline: DeadlineItem): Observable<DeadlinePayload> {
    return this.post<DeadlinePayload>('deadlines', { token, action: 'save', ...deadline });
  }

  profiles(token: string, page: number, pageSize: number, query: string, sortField: string, sortDirection: string): Observable<ProfilesPayload> {
    return this.post<ProfilesPayload>('profiles', { token, action: 'list', page, pageSize, query, sortField, sortDirection });
  }

  saveProfile(token: string, profile: Profile, page: number, pageSize: number, query: string, sortField: string, sortDirection: string): Observable<ProfilesPayload> {
    return this.post<ProfilesPayload>('profiles', { token, action: 'save', page, pageSize, query, sortField, sortDirection, ...profile });
  }

  menus(token: string, page?: number, pageSize?: number, query?: string, sortField?: string, sortDirection?: string): Observable<MenusPayload> {
    return this.post<MenusPayload>('menus', { token, action: 'list', page, pageSize, query, sortField, sortDirection });
  }

  saveMenu(token: string, menu: Record<string, unknown>, page: number, pageSize: number, query: string, sortField: string, sortDirection: string): Observable<MenusPayload> {
    return this.post<MenusPayload>('menus', { token, action: 'save', page, pageSize, query, sortField, sortDirection, ...menu });
  }

  reorderMenus(token: string, items: Array<{ id: string; displayOrder: number }>): Observable<MenusPayload> {
    return this.post<MenusPayload>('menus', { token, action: 'reorder', items });
  }

  deleteMenu(token: string, id: string, page: number, pageSize: number, query: string, sortField: string, sortDirection: string): Observable<MenusPayload> {
    return this.post<MenusPayload>('menus', { token, action: 'delete', id, page, pageSize, query, sortField, sortDirection });
  }

  saveSectionIcons(token: string, sectionIcons: Record<string, string>, page: number, pageSize: number, query: string, sortField: string, sortDirection: string): Observable<MenusPayload> {
    return this.post<MenusPayload>('menus', { token, action: 'saveSectionIcons', sectionIcons, page, pageSize, query, sortField, sortDirection });
  }

  apiKeys(token: string): Observable<ApiKeysPayload> {
    return this.post<ApiKeysPayload>('api-keys', { token, action: 'list' });
  }

  saveApiKey(token: string, payload: Record<string, unknown>): Observable<ApiKeysPayload> {
    return this.post<ApiKeysPayload>('api-keys', { token, action: 'save', ...payload });
  }

  regenerateApiKey(token: string, id: string): Observable<ApiKeysPayload> {
    return this.post<ApiKeysPayload>('api-keys', { token, action: 'regenerate', id });
  }

  deleteApiKey(token: string, id: string): Observable<ApiKeysPayload> {
    return this.post<ApiKeysPayload>('api-keys', { token, action: 'delete', id });
  }

  smtp(token: string): Observable<SmtpSettings> {
    return this.post<SmtpSettings>('smtp', { token, action: 'get' });
  }

  saveSmtp(token: string, payload: Record<string, unknown>): Observable<SmtpSettings> {
    return this.post<SmtpSettings>('smtp', { token, action: 'save', ...payload });
  }

  testSmtp(token: string): Observable<SmtpSettings> {
    return this.post<SmtpSettings>('smtp', { token, action: 'test' });
  }

  favorites(token: string): Observable<FavoritesPayload> {
    return this.post<FavoritesPayload>('favorites', { token, action: 'list' });
  }

  favoriteStatus(token: string, route: string, pageUrl: string): Observable<FavoritesPayload> {
    return this.post<FavoritesPayload>('favorites', { token, action: 'status', route, pageUrl });
  }

  toggleFavorite(token: string, route: string, pageUrl: string): Observable<FavoritesPayload> {
    return this.post<FavoritesPayload>('favorites', { token, action: 'toggle', route, pageUrl });
  }

  removeFavorite(token: string, id: string): Observable<FavoritesPayload> {
    return this.post<FavoritesPayload>('favorites', { token, action: 'remove', id });
  }

  reorderFavorites(token: string, ids: string[]): Observable<FavoritesPayload> {
    return this.post<FavoritesPayload>('favorites', { token, action: 'reorder', ids });
  }

  history(token: string): Observable<HistoryPayload> {
    return this.post<HistoryPayload>('history', { token, action: 'list' });
  }

  clearHistory(token: string): Observable<HistoryPayload> {
    return this.post<HistoryPayload>('history', { token, action: 'clear' });
  }

  trackHistory(token: string, pageTitle: string, pageUrl: string): Observable<HistoryPayload> {
    return this.post<HistoryPayload>('history', { token, action: 'track', pageTitle, pageUrl });
  }

  savePreferences(token: string, payload: Record<string, unknown>): Observable<Preferences> {
    return this.post<Preferences>('preferences', { token, ...payload });
  }

  logs(token: string): Observable<LogsPayload> {
    return this.post<LogsPayload>('logs', { token });
  }

  versions(token: string): Observable<VersionsPayload> {
    return this.post<VersionsPayload>('versions', { token, action: 'get' });
  }

  saveVersions(token: string, payload: Record<string, unknown>): Observable<VersionsPayload> {
    return this.post<VersionsPayload>('versions', { token, action: 'save', ...payload });
  }

  backup(token: string): Observable<BackupPayload> {
    return this.post<BackupPayload>('backup', { token, action: 'get' });
  }

  runBackup(token: string): Observable<BackupPayload> {
    return this.post<BackupPayload>('backup', { token, action: 'run' });
  }

  profile(token: string): Observable<ProfilePayload> {
    return this.post<ProfilePayload>('profile', { token, action: 'get' });
  }

  saveProfilePersonal(token: string, payload: Record<string, unknown>): Observable<ProfilePayload> {
    return this.post<ProfilePayload>('profile', { token, action: 'savePersonal', ...payload });
  }

  saveProfilePassword(token: string, payload: Record<string, unknown>): Observable<ProfilePayload> {
    return this.post<ProfilePayload>('profile', { token, action: 'savePassword', ...payload });
  }

  saveProfileLoginMethod(token: string, payload: Record<string, unknown>): Observable<ProfilePayload> {
    return this.post<ProfilePayload>('profile', { token, action: 'saveLoginMethod', ...payload });
  }

  saveProfilePhoto(token: string, photoData: string): Observable<ProfilePayload> {
    return this.post<ProfilePayload>('profile', { token, action: 'savePhoto', photoData });
  }

  private post<T>(path: string, payload: Record<string, unknown>): Observable<T> {
    return this.http.post<PortalEnvelope<T>>(`${PORTAL_BASE_URL}/${path}`, {
      apikey: PORTAL_API_KEY,
      ...payload
    }).pipe(
      map((response) => {
        if (!response.success) {
          throw new Error(response.error || 'Operazione non completata.');
        }
        return response.data as T;
      }),
      catchError((error: unknown) => {
        if (error instanceof Error && !(error instanceof HttpErrorResponse)) {
          return throwError(() => error);
        }

        const httpError = error as HttpErrorResponse;
        const backendMessage = this.extractBackendError(httpError);
        return throwError(() => new Error(backendMessage || 'Errore di comunicazione con il server.'));
      })
    );
  }

  private extractBackendError(error: HttpErrorResponse): string {
    const payload = error.error;
    if (payload && typeof payload === 'object') {
      const message = (payload as { error?: string; message?: string }).error || (payload as { message?: string }).message;
      if (message) {
        return message;
      }
    }

    if (typeof payload === 'string') {
      try {
        const parsed = JSON.parse(payload) as { error?: string; message?: string };
        if (parsed.error || parsed.message) {
          return parsed.error || parsed.message || '';
        }
      } catch {
        return payload;
      }
      return payload;
    }

    return '';
  }
}
