import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { menuAccessGuard } from './core/guards/menu-access.guard';
import { AppShellComponent } from './layout/app-shell/app-shell.component';
import { AuthSettingsComponent } from './pages/auth-settings/auth-settings.component';
import { BackupComponent } from './pages/backup/backup.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { DeadlinesComponent } from './pages/deadlines/deadlines.component';
import { FavoritesComponent } from './pages/favorites/favorites.component';
import { GdprComponent } from './pages/gdpr/gdpr.component';
import { HistoryComponent } from './pages/history/history.component';
import { LogsComponent } from './pages/logs/logs.component';
import { ApiKeysComponent } from './pages/api-keys/api-keys.component';
import { LoginComponent } from './pages/login/login.component';
import { MandatoryPasswordChangeComponent } from './pages/mandatory-password-change/mandatory-password-change.component';
import { MenuOrderComponent } from './pages/menu-order/menu-order.component';
import { MenusComponent } from './pages/menus/menus.component';
import { NotFoundComponent } from './pages/not-found/not-found.component';
import { OrganizationsComponent } from './pages/organizations/organizations.component';
import { PrivacyComponent } from './pages/privacy/privacy.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { ProfilesComponent } from './pages/profiles/profiles.component';
import { SmtpSettingsComponent } from './pages/smtp-settings/smtp-settings.component';
import { TemplateComponent } from './pages/template/template.component';
import { TestUiComponent } from './pages/test-ui/test-ui.component';
import { UsersComponent } from './pages/users/users.component';
import { VersionsComponent } from './pages/versions/versions.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'cambio-password-obbligatorio', component: MandatoryPasswordChangeComponent, canActivate: [authGuard] },
  {
    path: '',
    component: AppShellComponent,
    canActivate: [authGuard],
    canActivateChild: [menuAccessGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', component: DashboardComponent },
      { path: 'organizzazioni', component: OrganizationsComponent },
      { path: 'admin-users', component: UsersComponent },
      { path: 'admin-profiles', component: ProfilesComponent },
      { path: 'admin-menus', component: MenusComponent },
      { path: 'admin-ordinemenu', component: MenuOrderComponent },
      { path: 'api-keys', component: ApiKeysComponent },
      { path: 'chiavi-api', component: ApiKeysComponent },
      { path: 'preferiti', component: FavoritesComponent },
      { path: 'cronologia', component: HistoryComponent },
      { path: 'database-backup', component: BackupComponent },
      { path: 'auth-settings', component: AuthSettingsComponent },
      { path: 'profile', component: ProfileComponent },
      { path: 'template', component: TemplateComponent },
      { path: 'test-ui', component: TestUiComponent },
      { path: 'system-versions', component: VersionsComponent },
      { path: 'application-logs', component: LogsComponent },
      { path: 'privacy', component: PrivacyComponent },
      { path: 'gdpr', component: GdprComponent },
      { path: 'smtp', component: SmtpSettingsComponent },
      { path: 'smtp-settings', component: SmtpSettingsComponent },
      { path: 'calendario', component: DeadlinesComponent },
      { path: '**', component: NotFoundComponent }
    ]
  },
  { path: '**', redirectTo: '' }
];
