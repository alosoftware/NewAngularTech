import { CommonModule, DOCUMENT } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Subject, debounceTime, distinctUntilChanged, finalize, map } from 'rxjs';
import { MenuAdminItem, MenuAdminSection, MenusPayload } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { FormErrorSummaryComponent } from '../../shared/components/form-error-summary/form-error-summary.component';
import { FormModalComponent } from '../../shared/components/form-modal/form-modal.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { StandardTablePaginatorComponent } from '../../shared/components/standard-table-paginator/standard-table-paginator.component';
import { StandardToggleComponent } from '../../shared/components/standard-toggle/standard-toggle.component';
import { TableCardComponent } from '../../shared/components/table-card/table-card.component';
import { TableSortButtonComponent, TableSortDirection } from '../../shared/components/table-sort-button/table-sort-button.component';

@Component({
  selector: 'app-menus',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MatFormFieldModule, MatInputModule, ConfirmDialogComponent, FormErrorSummaryComponent, FormModalComponent, PageHeaderComponent, StandardTablePaginatorComponent, StandardToggleComponent, TableCardComponent, TableSortButtonComponent],
  templateUrl: './menus.component.html',
  styleUrl: './menus.component.css'
})
export class MenusComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  private readonly filterChanges = new Subject<string>();
  private tableRequestId = 0;

  readonly form = this.fb.nonNullable.group({
    id: [''],
    code: [''],
    title: ['', Validators.required],
    menuType: ['FIRST_LEVEL'],
    parentId: [''],
    accessLevel: ['AUTHENTICATED'],
    visualStyle: ['ICON'],
    iconCode: ['circle'],
    colorCode: [''],
    displayOrder: [0, Validators.min(0)],
    link: ['#'],
    altText: [''],
    sectionName: [''],
    isActive: [true]
  });

  payload: MenusPayload = { items: [], allItems: [], sections: [], iconOptions: [], page: 1, pageSize: 15, totalPages: 1, totalRecords: 0, sortField: '', sortDirection: '' };
  filter = '';
  currentPage = 1;
  pageSize = 15;
  sortField = '';
  sortDirection: TableSortDirection = '';
  loading = true;
  saving = false;
  pageError = '';
  formError = '';
  sectionError = '';
  searchHelpOpen = false;
  modalOpen = false;
  sectionIconsOpen = false;
  deleteConfirmOpen = false;
  sectionDraft: MenuAdminSection[] = [];

  ngOnInit(): void {
    this.bindTableFilter();
    this.load();
  }

  closeSearchHelp(): void {
    this.searchHelpOpen = false;
  }

  closeEditor(): void {
    if (this.saving) {
      return;
    }
    this.deleteConfirmOpen = false;
    this.modalOpen = false;
    this.formError = '';
  }

  closeSectionIcons(): void {
    if (this.saving) {
      return;
    }
    this.sectionIconsOpen = false;
    this.sectionError = '';
  }

  onFilterChange(value: string): void {
    this.filter = value;
    this.filterChanges.next(value);
  }

  onPageSizeChange(value: string | number): void {
    if (this.loading) {
      return;
    }
    this.pageSize = Number(value);
    this.currentPage = 1;
    this.load();
  }

  goToPage(page: number): void {
    const target = Math.max(1, Math.min(page, this.payload.totalPages ?? 1));
    if (target === this.currentPage || this.loading) {
      return;
    }
    this.currentPage = target;
    this.load();
  }

  toggleSort(column: string): void {
    if (this.sortField !== column) {
      this.sortField = column;
      this.sortDirection = 'asc';
    } else if (this.sortDirection === 'asc') {
      this.sortDirection = 'desc';
    } else {
      this.sortField = '';
      this.sortDirection = '';
    }
    this.currentPage = 1;
    this.load();
  }

  ariaSort(column: string): 'ascending' | 'descending' | null {
    if (this.sortField !== column || !this.sortDirection) {
      return null;
    }
    return this.sortDirection === 'asc' ? 'ascending' : 'descending';
  }

  parentOptions(): MenuAdminItem[] {
    const currentId = this.form.value.id || '';
    return [...(this.payload.allItems ?? this.payload.items)]
      .filter((item) => item.id !== currentId)
      .sort((a, b) => a.title.localeCompare(b.title));
  }

  openNew(): void {
    this.form.reset({
      id: '', code: '', title: '', menuType: 'FIRST_LEVEL', parentId: '', accessLevel: 'AUTHENTICATED',
      visualStyle: 'ICON', iconCode: 'circle', colorCode: '', displayOrder: 0, link: '#', altText: '',
      sectionName: this.payload.sections[0]?.name || 'Amministra', isActive: true
    });
    this.formError = '';
    this.modalOpen = true;
  }

  openEdit(item: MenuAdminItem): void {
    this.form.reset({
      id: item.id || '', code: item.code, title: item.title, menuType: item.menuType, parentId: item.parentId,
      accessLevel: item.accessLevel, visualStyle: item.visualStyle, iconCode: item.iconCode || 'circle',
      colorCode: item.colorCode || '', displayOrder: item.displayOrder, link: item.link, altText: item.altText,
      sectionName: item.sectionName, isActive: item.isActive
    });
    this.formError = '';
    this.modalOpen = true;
  }

  openSectionIcons(): void {
    this.sectionDraft = this.payload.sections
      .map((section) => ({ ...section }))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
    this.sectionError = '';
    this.sectionIconsOpen = true;
  }

  requestDelete(): void {
    if (this.form.value.id && !this.saving) {
      this.deleteConfirmOpen = true;
    }
  }

  cancelDelete(): void {
    if (!this.saving) {
      this.deleteConfirmOpen = false;
    }
  }

  save(): void {
    if (this.saving) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError = 'Controlla il titolo e l’ordine della voce menu prima di salvare.';
      this.focusFirstInvalidControl();
      return;
    }

    this.saving = true;
    this.formError = '';
    const raw = this.form.getRawValue();
    this.api.saveMenu(this.auth.requireToken(), { ...raw, displayOrder: Number(raw.displayOrder) }, this.currentPage, this.pageSize, this.filter, this.sortField, this.sortDirection).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
        this.syncTableState(payload);
        this.modalOpen = false;
        this.formError = '';
      },
      error: (err: Error) => {
        this.formError = err.message || 'Salvataggio menu non riuscito.';
      }
    });
  }

  deleteCurrent(): void {
    const id = this.form.value.id || '';
    if (!id || this.saving) {
      return;
    }

    this.saving = true;
    this.formError = '';
    this.api.deleteMenu(this.auth.requireToken(), id, this.currentPage, this.pageSize, this.filter, this.sortField, this.sortDirection).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
        this.syncTableState(payload);
        this.deleteConfirmOpen = false;
        this.modalOpen = false;
      },
      error: (err: Error) => {
        this.deleteConfirmOpen = false;
        this.formError = err.message || 'Eliminazione menu non riuscita.';
      }
    });
  }

  saveSectionIcons(): void {
    if (this.saving) {
      return;
    }
    this.saving = true;
    this.sectionError = '';
    const sectionIcons = this.sectionDraft.reduce<Record<string, string>>((acc, section) => {
      acc[section.id] = section.icon || 'circle';
      return acc;
    }, {});
    this.api.saveSectionIcons(this.auth.requireToken(), sectionIcons, this.currentPage, this.pageSize, this.filter, this.sortField, this.sortDirection).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
        this.syncTableState(payload);
        this.sectionIconsOpen = false;
        this.sectionError = '';
      },
      error: (err: Error) => {
        this.sectionError = err.message || 'Salvataggio icone sezione non riuscito.';
      }
    });
  }

  menuTypeLabel(value: string): string {
    return { MASTER: 'Master / separatore', FIRST_LEVEL: 'Primo livello', SECOND_LEVEL: 'Secondo livello' }[value] || value || '—';
  }

  accessLevelLabel(value: string): string {
    return { AUTHENTICATED: 'Utenti autenticati', ADMIN: 'Amministratori', SUPER_ADMIN: 'Solo super admin' }[value] || value || '—';
  }

  iconPath(iconCode: string): string {
    const rawCode = (iconCode || 'circle').toLowerCase().replace(/[^a-z0-9-]/g, '');
    const code = rawCode === 'menu' ? 'list'
      : rawCode === 'mail' ? 'envelope'
        : rawCode === 'users' ? 'people'
          : rawCode === 'sort' ? 'sort-down'
            : rawCode === 'building' ? 'buildings'
              : rawCode === 'shield' ? 'shield-check'
                : rawCode === 'info' ? 'info-circle' : rawCode;
    return `assets/vendor/bootstrap-icons/icons/${code || 'circle'}.svg`;
  }

  private load(): void {
    const requestId = ++this.tableRequestId;
    this.loading = true;
    this.pageError = '';
    this.api.menus(this.auth.requireToken(), this.currentPage, this.pageSize, this.filter, this.sortField, this.sortDirection).pipe(
      finalize(() => {
        if (requestId === this.tableRequestId) {
          this.loading = false;
        }
      })
    ).subscribe({
      next: (payload) => {
        if (requestId !== this.tableRequestId) {
          return;
        }
        this.payload = payload;
        this.syncTableState(payload);
      },
      error: (err: Error) => {
        if (requestId === this.tableRequestId) {
          this.pageError = err.message || 'Impossibile caricare i menu.';
        }
      }
    });
  }

  private bindTableFilter(): void {
    this.filterChanges.pipe(
      map((value) => value.trim()),
      debounceTime(300),
      distinctUntilChanged(),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(() => {
      this.currentPage = 1;
      this.load();
    });
  }

  private syncTableState(payload: MenusPayload): void {
    this.currentPage = payload.page ?? 1;
    this.pageSize = payload.pageSize ?? 15;
    this.sortField = payload.sortField ?? '';
    this.sortDirection = payload.sortDirection ?? '';
  }

  private focusFirstInvalidControl(): void {
    setTimeout(() => {
      this.document.querySelector<HTMLElement>('.menus-editor-form input.ng-invalid, .menus-editor-form select.ng-invalid')?.focus();
    });
  }
}
