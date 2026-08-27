import { CommonModule, DOCUMENT } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Subject, debounceTime, distinctUntilChanged, finalize, map } from 'rxjs';
import { Profile, ProfileMenuNode, ProfilesPayload } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { FormErrorSummaryComponent } from '../../shared/components/form-error-summary/form-error-summary.component';
import { FormModalComponent } from '../../shared/components/form-modal/form-modal.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { StandardTablePaginatorComponent } from '../../shared/components/standard-table-paginator/standard-table-paginator.component';
import { StandardToggleComponent } from '../../shared/components/standard-toggle/standard-toggle.component';
import { TableCardComponent } from '../../shared/components/table-card/table-card.component';
import { TableSortButtonComponent, TableSortDirection } from '../../shared/components/table-sort-button/table-sort-button.component';

interface ProfileTreeItem extends ProfileMenuNode {
  children: ProfileTreeItem[];
}

@Component({
  selector: 'app-profiles',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MatFormFieldModule, MatInputModule, FormErrorSummaryComponent, FormModalComponent, PageHeaderComponent, StandardTablePaginatorComponent, StandardToggleComponent, TableCardComponent, TableSortButtonComponent],
  templateUrl: './profiles.component.html',
  styleUrl: './profiles.component.css'
})
export class ProfilesComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  private readonly filterChanges = new Subject<string>();
  private readonly selectedMenuIds = new Set<string>();
  private tableRequestId = 0;

  readonly form = this.fb.nonNullable.group({
    id: [''],
    code: ['', [Validators.required, Validators.pattern(/^[A-Za-z][A-Za-z0-9_]{2,59}$/)]],
    name: ['', Validators.required],
    description: [''],
    isActive: [true]
  });

  payload: ProfilesPayload = { profiles: [], menus: [], page: 1, pageSize: 15, totalPages: 1, totalRecords: 0, sortField: '', sortDirection: '' };
  filter = '';
  currentPage = 1;
  pageSize = 15;
  sortField = '';
  sortDirection: TableSortDirection = '';
  loading = true;
  saving = false;
  pageError = '';
  formError = '';
  searchHelpOpen = false;
  modalOpen = false;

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
    this.modalOpen = false;
    this.formError = '';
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
    const target = Math.max(1, Math.min(page, this.payload.totalPages));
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

  menuTree(): ProfileTreeItem[] {
    const byParent = new Map<string, ProfileTreeItem[]>();
    const nodes = this.payload.menus.map((item) => ({ ...item, children: [] as ProfileTreeItem[] }));
    for (const node of nodes) {
      const parentKey = node.parentId || 'root';
      byParent.set(parentKey, [...(byParent.get(parentKey) ?? []), node]);
    }
    for (const node of nodes) {
      node.children = [...(byParent.get(node.id) ?? [])].sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label));
    }
    return [...(byParent.get('root') ?? [])].sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label));
  }

  openNew(): void {
    this.form.reset({ id: '', code: '', name: '', description: '', isActive: true });
    this.selectedMenuIds.clear();
    this.formError = '';
    this.modalOpen = true;
  }

  openEdit(profile: Profile): void {
    this.form.reset({
      id: profile.id,
      code: profile.code || '',
      name: profile.name,
      description: profile.description || '',
      isActive: profile.isActive ?? true
    });
    this.selectedMenuIds.clear();
    for (const menuId of profile.menuIds ?? []) {
      this.selectedMenuIds.add(menuId);
    }
    this.formError = '';
    this.modalOpen = true;
  }

  toggleMenu(node: ProfileTreeItem, checked: boolean): void {
    this.setNodeSelection(node, checked);
  }

  isMenuSelected(id: string): boolean {
    return this.selectedMenuIds.has(id);
  }

  save(): void {
    if (this.saving) {
      return;
    }
    if (this.form.invalid || !this.selectedMenuIds.size) {
      this.form.markAllAsTouched();
      this.formError = this.form.invalid
        ? 'Controlla codice e nome del profilo prima di salvare.'
        : 'Seleziona almeno una voce menu per il profilo.';
      this.focusFirstInvalidControl();
      return;
    }

    this.saving = true;
    this.formError = '';
    const raw = this.form.getRawValue();
    const profile: Profile = {
      ...raw,
      code: raw.code.trim().toUpperCase(),
      name: raw.name.trim(),
      description: raw.description.trim(),
      menuIds: [...this.selectedMenuIds]
    };
    this.api.saveProfile(this.auth.requireToken(), profile, this.currentPage, this.pageSize, this.filter, this.sortField, this.sortDirection).pipe(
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
        this.formError = err.message || 'Salvataggio profilo non riuscito.';
      }
    });
  }

  private setNodeSelection(node: ProfileTreeItem, checked: boolean): void {
    if (checked) {
      this.selectedMenuIds.add(node.id);
    } else {
      this.selectedMenuIds.delete(node.id);
    }
    for (const child of node.children) {
      this.setNodeSelection(child, checked);
    }
  }

  private load(): void {
    const requestId = ++this.tableRequestId;
    this.loading = true;
    this.pageError = '';
    this.api.profiles(this.auth.requireToken(), this.currentPage, this.pageSize, this.filter, this.sortField, this.sortDirection).pipe(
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
          this.pageError = err.message || 'Impossibile caricare i profili.';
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

  private syncTableState(payload: ProfilesPayload): void {
    this.currentPage = payload.page;
    this.pageSize = payload.pageSize;
    this.sortField = payload.sortField;
    this.sortDirection = payload.sortDirection;
  }

  private focusFirstInvalidControl(): void {
    setTimeout(() => {
      const invalidControl = this.document.querySelector<HTMLElement>(
        '.profiles-editor-form input.ng-invalid, .profiles-editor-form textarea.ng-invalid'
      );
      (invalidControl ?? this.document.querySelector<HTMLElement>('.permissions-tree input'))?.focus();
    });
  }
}
