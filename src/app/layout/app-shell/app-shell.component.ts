import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { MenuItem, MenuSection } from '../../core/models/portal.models';
import { menuUrlToRoute, normalizeRoutePath } from '../../core/utils/menu-routing.util';

@Component({
  selector: 'app-app-shell',
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.css'
})
export class AppShellComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private historyTrackingBound = false;

  loading = true;
  loadError = '';
  readonly shell = computed(() => this.auth.shell());

  ngOnInit(): void {
    if (this.auth.shell()) {
      this.bindHistoryTracking();
      this.loading = false;
      return;
    }

    this.auth.restoreSession().pipe(
      finalize(() => {
        this.loading = false;
      })
    ).subscribe({
      next: (shell) => {
        if (!shell) {
          this.router.navigate(['/login']);
          return;
        }
        this.bindHistoryTracking();
      },
      error: (err: Error) => {
        this.loadError = err.message || 'Impossibile caricare la sessione.';
        this.router.navigate(['/login']);
      }
    });
  }

  sections(): MenuSection[] {
    return [...(this.shell()?.menuSections ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  rootItems(sectionName: string): MenuItem[] {
    return (this.shell()?.menu ?? [])
      .filter((item) => item.section === sectionName && !item.parentId)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  childItems(parentId: string): MenuItem[] {
    return (this.shell()?.menu ?? [])
      .filter((item) => item.parentId === parentId)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  hasChildren(item: MenuItem): boolean {
    return this.childItems(item.id).length > 0;
  }

  iconPath(iconCode: string): string {
    const code = this.normalizeIconCode(iconCode);
    return `assets/vendor/bootstrap-icons/icons/${code || 'circle'}.svg`;
  }

  toRoute(url: string): string {
    return menuUrlToRoute(url, '/dashboard');
  }

  currentTitle(): string {
    const currentUrl = normalizeRoutePath(this.router.url, '/dashboard');
    const menuLabel = (this.shell()?.menu ?? [])
      .find((item) => menuUrlToRoute(item.url, '') === currentUrl)
      ?.label;
    if (menuLabel) {
      return menuLabel;
    }

    const titles: Record<string, string> = {
      '/dashboard': 'Dashboard',
      '/organizzazioni': 'Organizzazioni',
      '/admin-users': 'Gestione utenti',
      '/admin-profiles': 'Gestione profili',
      '/admin-menus': 'Gestione menu',
      '/admin-ordinemenu': 'Riordina menu',
      '/chiavi-api': 'Chiavi REST API',
      '/preferiti': 'Preferiti',
      '/cronologia': 'Cronologia',
      '/database-backup': 'Backup database',
      '/auth-settings': 'Autenticazione',
      '/profile': 'Profilo',
      '/system-versions': 'Versioni sistema',
      '/application-logs': 'Log sistema',
      '/privacy': 'Informativa privacy',
      '/gdpr': 'Informazioni GDPR',
      '/smtp-settings': 'Configurazione SMTP',
      '/calendario': 'Calendario scadenze'
    };
    return titles[currentUrl] ?? 'Portale';
  }

  private normalizeIconCode(iconCode: string): string {
    const code = (iconCode || 'circle').toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (code === 'menu') {
      return 'list';
    }
    if (code === 'mail') {
      return 'envelope';
    }
    if (code === 'users') {
      return 'people';
    }
    if (code === 'sort') {
      return 'sort-down';
    }
    if (code === 'building') {
      return 'buildings';
    }
    if (code === 'shield') {
      return 'shield-check';
    }
    if (code === 'info') {
      return 'info-circle';
    }
    return code || 'circle';
  }

  logout(): void {
    this.auth.logout().subscribe(() => {
      this.router.navigate(['/login']);
    });
  }

  canAccessRoute(route: string): boolean {
    return this.auth.hasRouteAccess(route);
  }

  private bindHistoryTracking(): void {
    if (this.historyTrackingBound) {
      return;
    }
    this.historyTrackingBound = true;
    this.trackCurrentPage();
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.trackCurrentPage();
    });
  }

  private trackCurrentPage(): void {
    const token = this.auth.token();
    if (!token) {
      return;
    }
    const pageUrl = normalizeRoutePath(this.router.url, '/dashboard');
    this.api.trackHistory(token, this.currentTitle(), pageUrl).subscribe({
      error: () => {
        // Avoid blocking navigation when history tracking is unavailable.
      }
    });
  }
}
