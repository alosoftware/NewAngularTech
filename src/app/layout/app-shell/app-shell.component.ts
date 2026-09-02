import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, finalize } from 'rxjs';
import {
  DeadlineItem,
  FavoriteItem,
  FavoritesPayload,
  HistoryItem,
  HistoryPayload,
  MenuItem,
  MenuSection,
  Preferences,
  VersionsPayload
} from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { menuUrlToRoute, normalizeRoutePath } from '../../core/utils/menu-routing.util';

type ShellPopover = 'calculator' | 'deadlines' | 'favorites' | 'history' | 'search' | 'user' | null;

@Component({
  selector: 'app-app-shell',
  imports: [CommonModule, FormsModule, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.css'
})
export class AppShellComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private historyTrackingBound = false;

  readonly shell = computed(() => this.auth.shell());

  loading = true;
  loadError = '';
  toolbarMessage = '';
  toolbarMessageTone: 'error' | 'success' = 'error';
  sidebarOpen = false;
  sidebarCollapsed = false;
  openPopover: ShellPopover = null;
  openSectionMenu = '';
  favoritesPayload: FavoritesPayload = { items: [] };
  historyPayload: HistoryPayload = { items: [] };
  deadlineItems: DeadlineItem[] = [];
  currentFavorite = false;
  favoriteBusy = false;
  historyBusy = false;
  favoritesBusy = false;
  deadlinesBusy = false;
  preferencesBusyKey = '';
  searchQuery = '';
  calculatorExpression = '';
  calculatorResult = '0';

  ngOnInit(): void {
    this.sidebarCollapsed = localStorage.getItem('nexora-sidebar') === 'collapsed';
    if (this.auth.shell()) {
      this.finishShellSetup();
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
        this.finishShellSetup();
      },
      error: (err: Error) => {
        this.loadError = err.message || 'Impossibile caricare la sessione.';
        this.router.navigate(['/login']);
      }
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest('.sidebar, .topbar, .shell-popover, .desktop-top-menu, .shell-user, .topbar-search')) {
      return;
    }
    this.closeTransientUi();
  }

  @HostListener('window:keydown.escape')
  onEscape(): void {
    this.closeTransientUi();
  }

  sections(): MenuSection[] {
    return [...(this.shell()?.menuSections ?? [])]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .filter((section) => this.rootItems(section.name).length > 0);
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
    const menuLabel = this.currentMenuItem()?.label;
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
      '/template': 'Template',
      '/test-ui': 'Test UI',
      '/system-versions': 'Versioni sistema',
      '/application-logs': 'Log sistema',
      '/privacy': 'Informativa privacy',
      '/gdpr': 'Informazioni GDPR',
      '/smtp-settings': 'Canali di comunicazione',
      '/smtp': 'Canali di comunicazione',
      '/calendario': 'Calendario scadenze'
    };
    return titles[this.currentRoute()] ?? 'Portale';
  }

  currentRoute(): string {
    return normalizeRoutePath(this.router.url, '/dashboard');
  }

  currentSection(): string {
    return this.currentMenuItem()?.section || '';
  }

  sidebarVersionsLine(): string {
    const versions = this.shell()?.systemVersions ?? this.defaultSystemVersions();
    return `DB ${versions.databaseVersion} · SW ${versions.softwareVersion} · API ${versions.apiVersion}`;
  }

  canAccessRoute(route: string): boolean {
    return this.auth.hasRouteAccess(route);
  }

  isCurrentRoute(route: string): boolean {
    return this.currentRoute() === normalizeRoutePath(route, '/dashboard');
  }

  isSectionActive(sectionName: string): boolean {
    return this.currentSection() === sectionName;
  }

  toggleSectionMenu(sectionName: string, event?: Event): void {
    event?.stopPropagation();
    this.openSectionMenu = this.openSectionMenu === sectionName ? '' : sectionName;
    if (this.openSectionMenu) {
      this.openPopover = null;
    }
  }

  openSearch(event?: Event): void {
    event?.stopPropagation();
    this.openSectionMenu = '';
    this.openPopover = this.openPopover === 'search' ? null : 'search';
    if (this.openPopover === 'search') {
      setTimeout(() => {
        document.getElementById('globalMenuSearchInput')?.focus();
      });
    }
  }

  searchResults(): MenuItem[] {
    const query = this.searchQuery.trim().toLowerCase();
    if (!query) {
      return [];
    }
    return (this.shell()?.menu ?? [])
      .filter((item) =>
        [item.label, item.section, item.url, item.altText].join(' ').toLowerCase().includes(query)
      )
      .slice(0, 10);
  }

  togglePopover(popover: Exclude<ShellPopover, 'search'>, event?: Event): void {
    event?.stopPropagation();
    const nextValue = this.openPopover === popover ? null : popover;
    this.openSectionMenu = '';
    this.openPopover = nextValue;
    if (!nextValue) {
      return;
    }
    if (nextValue === 'favorites') {
      this.loadFavorites();
    } else if (nextValue === 'history') {
      this.loadHistory();
    } else if (nextValue === 'deadlines') {
      this.loadDeadlines();
    }
  }

  closeTransientUi(): void {
    this.openPopover = null;
    this.openSectionMenu = '';
    this.sidebarOpen = false;
  }

  openMobileSidebar(): void {
    this.sidebarOpen = true;
  }

  closeMobileSidebar(): void {
    this.sidebarOpen = false;
  }

  toggleSidebarCollapse(): void {
    this.sidebarCollapsed = !this.sidebarCollapsed;
    localStorage.setItem('nexora-sidebar', this.sidebarCollapsed ? 'collapsed' : 'expanded');
  }

  logout(): void {
    this.auth.logout().subscribe(() => {
      this.router.navigate(['/login']);
    });
  }

  showFavoriteToggle(): boolean {
    return !!this.currentMenuItem();
  }

  toggleFavorite(): void {
    const menu = this.currentMenuItem();
    if (!menu || this.favoriteBusy) {
      return;
    }
    this.favoriteBusy = true;
    this.toolbarMessage = '';
    this.api.toggleFavorite(
      this.auth.requireToken(),
      menu.url || this.currentRoute(),
      this.currentRoute()
    ).pipe(
      finalize(() => {
        this.favoriteBusy = false;
      })
    ).subscribe({
      next: (payload) => {
        this.currentFavorite = !!payload.favorite;
        this.favoritesPayload = payload;
      },
      error: (err: Error) => {
        this.setToolbarMessage(err.message || 'Aggiornamento preferito non riuscito.');
      }
    });
  }

  recentFavorites(): FavoriteItem[] {
    return this.favoritesPayload.items.slice(0, 5);
  }

  recentHistory(): HistoryItem[] {
    return this.historyPayload.items.slice(0, 5);
  }

  todayDeadlineCount(): number {
    return this.deadlineItems.filter((item) => item.dueDate === this.todayKey()).length;
  }

  deadlinePreviewItems(): DeadlineItem[] {
    const todayItems = this.deadlineItems.filter((item) => item.dueDate === this.todayKey());
    return (todayItems.length ? todayItems : this.deadlineItems).slice(0, 5);
  }

  clearHistory(): void {
    if (this.historyBusy) {
      return;
    }
    this.historyBusy = true;
    this.api.clearHistory(this.auth.requireToken()).pipe(
      finalize(() => {
        this.historyBusy = false;
      })
    ).subscribe({
      next: (payload) => {
        this.historyPayload = payload;
      },
      error: (err: Error) => {
        this.setToolbarMessage(err.message || 'Cancellazione cronologia non riuscita.');
      }
    });
  }

  removeFavorite(item: FavoriteItem): void {
    if (this.favoritesBusy) {
      return;
    }
    this.favoritesBusy = true;
    this.api.removeFavorite(this.auth.requireToken(), item.id).pipe(
      finalize(() => {
        this.favoritesBusy = false;
      })
    ).subscribe({
      next: (payload) => {
        this.favoritesPayload = payload;
        this.refreshFavoriteStatus();
      },
      error: (err: Error) => {
        this.setToolbarMessage(err.message || 'Rimozione preferito non riuscita.');
      }
    });
  }

  preferences(): Preferences {
    return this.shell()?.preferences ?? {
      colorMode: 'light',
      colorTheme: 'nexora',
      menuStyle: 'flat',
      sidebarColorMode: 'system',
      layoutDensity: 'compact',
      navigationLayout: 'sidebar'
    };
  }

  toggleTheme(): void {
    const previous = this.preferences();
    const nextValue = previous.colorMode === 'dark' ? 'light' : 'dark';
    this.persistPreferences(
      { color_mode: nextValue },
      { ...previous, colorMode: nextValue },
      previous,
      'colorMode'
    );
  }

  toggleMenuStyle(): void {
    const previous = this.preferences();
    const nextValue = previous.menuStyle === '3d' ? 'flat' : '3d';
    this.persistPreferences(
      { menu_style: nextValue },
      { ...previous, menuStyle: nextValue },
      previous,
      'menuStyle'
    );
  }

  setSidebarTheme(value: string): void {
    const previous = this.preferences();
    this.persistPreferences(
      { sidebar_color_mode: value },
      { ...previous, sidebarColorMode: value },
      previous,
      'sidebarColorMode'
    );
  }

  setNavigationLayout(value: string): void {
    const previous = this.preferences();
    this.persistPreferences(
      { navigation_layout: value },
      { ...previous, navigationLayout: value },
      previous,
      'navigationLayout'
    );
  }

  setLayoutDensity(value: string): void {
    const previous = this.preferences();
    this.persistPreferences(
      { layout_density: value },
      { ...previous, layoutDensity: value },
      previous,
      'layoutDensity'
    );
  }

  appendCalculator(value: string): void {
    this.calculatorExpression += value;
    this.previewCalculator();
  }

  clearCalculator(): void {
    this.calculatorExpression = '';
    this.calculatorResult = '0';
  }

  backspaceCalculator(): void {
    this.calculatorExpression = this.calculatorExpression.slice(0, -1);
    this.previewCalculator();
  }

  evaluateCalculator(): void {
    this.calculatorResult = this.evaluateExpression(this.calculatorExpression);
    if (this.calculatorResult !== 'Errore') {
      this.calculatorExpression = this.calculatorResult;
    }
  }

  private finishShellSetup(): void {
    this.applyRootPreferences(this.preferences());
    this.bindHistoryTracking();
    this.bindRouteState();
    this.refreshFavoriteStatus();
  }

  private bindRouteState(): void {
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.closeTransientUi();
      this.toolbarMessage = '';
      this.applyRootPreferences(this.preferences());
      this.refreshFavoriteStatus();
    });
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
    this.api.trackHistory(token, this.currentTitle(), this.currentRoute()).subscribe({
      error: () => {
        // Avoid blocking navigation when history tracking is unavailable.
      }
    });
  }

  private loadFavorites(): void {
    this.favoritesBusy = true;
    this.api.favorites(this.auth.requireToken()).pipe(
      finalize(() => {
        this.favoritesBusy = false;
      })
    ).subscribe({
      next: (payload) => {
        this.favoritesPayload = payload;
      },
      error: (err: Error) => {
        this.setToolbarMessage(err.message || 'Impossibile caricare i preferiti.');
      }
    });
  }

  private loadHistory(): void {
    this.historyBusy = true;
    this.api.history(this.auth.requireToken()).pipe(
      finalize(() => {
        this.historyBusy = false;
      })
    ).subscribe({
      next: (payload) => {
        this.historyPayload = payload;
      },
      error: (err: Error) => {
        this.setToolbarMessage(err.message || 'Impossibile caricare la cronologia.');
      }
    });
  }

  private loadDeadlines(): void {
    this.deadlinesBusy = true;
    this.api.deadlines(this.auth.requireToken()).pipe(
      finalize(() => {
        this.deadlinesBusy = false;
      })
    ).subscribe({
      next: (payload) => {
        this.deadlineItems = payload.items;
      },
      error: (err: Error) => {
        this.setToolbarMessage(err.message || 'Impossibile caricare le scadenze.');
      }
    });
  }

  private persistPreferences(
    payload: Record<string, unknown>,
    nextPreferences: Preferences,
    previousPreferences: Preferences,
    busyKey: string
  ): void {
    if (this.preferencesBusyKey) {
      return;
    }
    this.preferencesBusyKey = busyKey;
    this.toolbarMessage = '';
    this.auth.updatePreferences(nextPreferences);
    this.applyRootPreferences(nextPreferences);

    this.api.savePreferences(this.auth.requireToken(), payload).pipe(
      finalize(() => {
        this.preferencesBusyKey = '';
      })
    ).subscribe({
      next: (preferences) => {
        this.auth.updatePreferences(preferences);
        this.applyRootPreferences(preferences);
      },
      error: (err: Error) => {
        this.auth.updatePreferences(previousPreferences);
        this.applyRootPreferences(previousPreferences);
        this.setToolbarMessage(err.message || 'Salvataggio preferenze non riuscito.');
      }
    });
  }

  private applyRootPreferences(preferences: Preferences): void {
    const root = document.documentElement;
    root.dataset['theme'] = preferences.colorMode;
    root.dataset['template'] = preferences.colorTheme;
    root.dataset['menuStyle'] = preferences.menuStyle;
    root.dataset['sidebarTheme'] = preferences.sidebarColorMode;
    root.dataset['layoutDensity'] = preferences.layoutDensity;
    root.dataset['navigationLayout'] = preferences.navigationLayout;
    root.dataset['density'] = preferences.layoutDensity === 'compact' ? 'compact' : 'expanded';
  }

  private refreshFavoriteStatus(): void {
    const menu = this.currentMenuItem();
    if (!menu) {
      this.currentFavorite = false;
      return;
    }
    this.api.favoriteStatus(
      this.auth.requireToken(),
      menu.url || this.currentRoute(),
      this.currentRoute()
    ).subscribe({
      next: (payload) => {
        this.currentFavorite = !!payload.favorite;
      },
      error: () => {
        this.currentFavorite = false;
      }
    });
  }

  private currentMenuItem(): MenuItem | undefined {
    const route = this.currentRoute();
    return (this.shell()?.menu ?? []).find((item) => menuUrlToRoute(item.url, '') === route);
  }

  private defaultSystemVersions(): VersionsPayload {
    return {
      id: 0,
      databaseVersion: '1.0.0',
      softwareVersion: '1.0.0',
      apiVersion: '1.0.0',
      updatedAt: ''
    };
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
    if (code === 'calendar') {
      return 'calendar-event';
    }
    return code || 'circle';
  }

  private setToolbarMessage(message: string, tone: 'error' | 'success' = 'error'): void {
    this.toolbarMessageTone = tone;
    this.toolbarMessage = message;
  }

  private todayKey(): string {
    const now = new Date();
    const month = `${now.getMonth() + 1}`.padStart(2, '0');
    const day = `${now.getDate()}`.padStart(2, '0');
    return `${now.getFullYear()}-${month}-${day}`;
  }

  private previewCalculator(): void {
    if (!this.calculatorExpression.trim()) {
      this.calculatorResult = '0';
      return;
    }
    this.calculatorResult = this.evaluateExpression(this.calculatorExpression);
  }

  private evaluateExpression(source: string): string {
    const sanitized = source.replace(/[^0-9+\-*/().,%\s]/g, '').replace(/%/g, '/100');
    if (!sanitized.trim()) {
      return '0';
    }
    try {
      const result = Function(`"use strict"; return (${sanitized});`)();
      if (typeof result !== 'number' || !Number.isFinite(result)) {
        return 'Errore';
      }
      return Number.isInteger(result) ? `${result}` : result.toFixed(2).replace(/\.00$/, '');
    } catch {
      return 'Errore';
    }
  }
}
