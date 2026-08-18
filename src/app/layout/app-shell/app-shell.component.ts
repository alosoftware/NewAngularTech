import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { MenuItem, MenuSection } from '../../core/models/portal.models';

@Component({
  selector: 'app-app-shell',
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.css'
})
export class AppShellComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  loading = true;
  loadError = '';
  readonly shell = computed(() => this.auth.shell());

  ngOnInit(): void {
    if (this.auth.shell()) {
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
        }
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
    const code = (iconCode || 'circle').toLowerCase().replace(/[^a-z0-9-]/g, '');
    return `assets/vendor/bootstrap-icons/icons/${code || 'circle'}.svg`;
  }

  toRoute(url: string): string {
    return this.normalizeMenuUrl(url);
  }

  currentTitle(): string {
    const currentUrl = this.router.url.split('?')[0].toLowerCase();
    const menuLabel = (this.shell()?.menu ?? [])
      .find((item) => this.normalizeMenuUrl(item.url) === currentUrl)
      ?.label;
    if (menuLabel) {
      return menuLabel;
    }

    const titles: Record<string, string> = {
      '/dashboard': 'Dashboard',
      '/organizzazioni': 'Organizzazioni',
      '/admin-users': 'Gestione utenti',
      '/calendario': 'Calendario scadenze'
    };
    return titles[currentUrl] ?? 'Portale';
  }

  private normalizeMenuUrl(url: string): string {
    const path = (url || '').split('?')[0].trim().toLowerCase();
    const mapping: Record<string, string> = {
      'dashboard.php': '/dashboard',
      'calendario.php': '/calendario',
      'organizzazioni.php': '/organizzazioni',
      'admin-users.php': '/admin-users'
    };

    if (!path) {
      return '/dashboard';
    }
    if (mapping[path]) {
      return mapping[path];
    }
    if (path.startsWith('/')) {
      return path;
    }

    const slug = path
      .replace(/\.php$/i, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    return slug ? `/${slug}` : '/dashboard';
  }

  logout(): void {
    this.auth.logout().subscribe(() => {
      this.router.navigate(['/login']);
    });
  }
}
