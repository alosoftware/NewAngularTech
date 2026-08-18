import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import {
  DashboardData,
  DeadlineItem,
  DeadlinePayload,
  LoginPayload,
  LoginResponse,
  Organization,
  PortalEnvelope,
  ShellData,
  UserPayload,
  UsersPayload
} from '../models/portal.models';

const PORTAL_API_KEY = '5a5c1133c64470ac5d725031a7ef325b';
const BACKEND_BASE_URL = 'http://localhost:9090/NewAngularTech';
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

  organizations(token: string): Observable<Organization[]> {
    return this.post<Organization[]>('organizations', { token, action: 'list' });
  }

  saveOrganization(token: string, organization: Organization): Observable<Organization[]> {
    return this.post<Organization[]>('organizations', { token, action: 'save', ...organization });
  }

  users(token: string): Observable<UsersPayload> {
    return this.post<UsersPayload>('users', { token, action: 'list' });
  }

  saveUser(token: string, user: UserPayload): Observable<UsersPayload> {
    return this.post<UsersPayload>('users', { token, action: 'save', ...user });
  }

  deadlines(token: string): Observable<DeadlinePayload> {
    return this.post<DeadlinePayload>('deadlines', { token, action: 'list' });
  }

  saveDeadline(token: string, deadline: DeadlineItem): Observable<DeadlinePayload> {
    return this.post<DeadlinePayload>('deadlines', { token, action: 'save', ...deadline });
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
      })
    );
  }
}
