import { CommonModule, DOCUMENT } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Subject, debounceTime, distinctUntilChanged, finalize, map } from 'rxjs';
import { Role, UserItem, UserPayload, UsersPayload } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { FormErrorSummaryComponent } from '../../shared/components/form-error-summary/form-error-summary.component';
import { FormModalComponent } from '../../shared/components/form-modal/form-modal.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { StandardTablePaginatorComponent } from '../../shared/components/standard-table-paginator/standard-table-paginator.component';
import { StandardToggleComponent } from '../../shared/components/standard-toggle/standard-toggle.component';
import { TableCardComponent } from '../../shared/components/table-card/table-card.component';
import { TableSortButtonComponent, TableSortDirection } from '../../shared/components/table-sort-button/table-sort-button.component';

@Component({
  selector: 'app-users',
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MatFormFieldModule, MatInputModule, FormErrorSummaryComponent, FormModalComponent, PageHeaderComponent, StandardTablePaginatorComponent, StandardToggleComponent, TableCardComponent, TableSortButtonComponent],
  standalone: true,
  templateUrl: './users.component.html',
  styleUrl: './users.component.css'
})
export class UsersComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  private readonly filterChanges = new Subject<string>();
  private tableRequestId = 0;

  readonly form = this.fb.nonNullable.group({
    id: [''],
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
    password: [''],
    loginMethod: ['PASSWORD', Validators.required],
    roleId: ['', Validators.required],
    profileId: [''],
    isActive: [true]
  });

  payload: UsersPayload = { users: [], roles: [], profiles: [], page: 1, pageSize: 15, totalPages: 1, totalRecords: 0, sortField: '', sortDirection: '' };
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

  openNew(): void {
    this.form.reset({
      id: '',
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      loginMethod: 'PASSWORD',
      roleId: this.payload.roles[0]?.id || '',
      profileId: '',
      isActive: true
    });
    this.formError = '';
    this.modalOpen = true;
  }

  openEdit(user: UserItem): void {
    this.form.reset({
      id: user.id || '',
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      password: '',
      loginMethod: user.loginMethod,
      roleId: user.roleId,
      profileId: user.profileId,
      isActive: user.isActive
    });
    this.formError = '';
    this.modalOpen = true;
  }

  save(): void {
    if (this.form.invalid || this.saving) {
      this.form.markAllAsTouched();
      this.formError = 'Controlla i campi obbligatori evidenziati prima di salvare.';
      this.focusFirstInvalidControl();
      return;
    }

    this.saving = true;
    this.formError = '';
    const payload = this.form.getRawValue() as UserPayload;
    this.api.saveUser(this.auth.requireToken(), payload, this.currentPage, this.pageSize, this.filter, this.sortField, this.sortDirection).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (data) => {
        this.payload = data;
        this.syncTableState(data);
        this.modalOpen = false;
        this.formError = '';
      },
      error: (err: Error) => {
        this.formError = err.message || 'Salvataggio utente non riuscito.';
      }
    });
  }

  roleName(roleId: string): string {
    return this.payload.roles.find((role) => role.id === roleId)?.name || '—';
  }

  loginMethodLabel(loginMethod: string): string {
    return {
      PASSWORD: 'Password',
      EMAIL_OTP: 'Codice email',
      PASSWORD_EMAIL_OTP: 'Password + email',
      PASSWORD_TOTP: 'Password + Authenticator'
    }[loginMethod] || loginMethod || '—';
  }

  private load(): void {
    const requestId = ++this.tableRequestId;
    this.loading = true;
    this.pageError = '';
    this.api.users(this.auth.requireToken(), this.currentPage, this.pageSize, this.filter, this.sortField, this.sortDirection).pipe(
      finalize(() => {
        if (requestId === this.tableRequestId) {
          this.loading = false;
        }
      })
    ).subscribe({
      next: (data) => {
        if (requestId !== this.tableRequestId) {
          return;
        }
        this.payload = data;
        this.syncTableState(data);
      },
      error: (err: Error) => {
        if (requestId === this.tableRequestId) {
          this.pageError = err.message || 'Impossibile caricare gli utenti.';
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

  private syncTableState(payload: UsersPayload): void {
    this.currentPage = payload.page;
    this.pageSize = payload.pageSize;
    this.sortField = payload.sortField;
    this.sortDirection = payload.sortDirection;
  }

  private focusFirstInvalidControl(): void {
    setTimeout(() => {
      const control = this.document.querySelector<HTMLElement>(
        '.users-editor-form input.ng-invalid, .users-editor-form select.ng-invalid'
      );
      control?.focus();
    });
  }
}
