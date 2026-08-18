import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { Role, UserItem, UserPayload, UsersPayload } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-users',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './users.component.html',
  styleUrl: './users.component.css'
})
export class UsersComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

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

  payload: UsersPayload = { users: [], roles: [], profiles: [] };
  filter = '';
  loading = true;
  saving = false;
  error = '';
  modalOpen = false;

  ngOnInit(): void {
    this.load();
  }

  filteredUsers(): UserItem[] {
    const query = this.filter.trim().toLowerCase();
    if (!query) {
      return this.payload.users;
    }
    return this.payload.users.filter((item) =>
      [item.firstName, item.lastName, item.email, item.phone, item.roleName, item.profileName].join(' ').toLowerCase().includes(query)
    );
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
    this.modalOpen = true;
  }

  save(): void {
    if (this.form.invalid || this.saving) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving = true;
    this.error = '';
    const payload = this.form.getRawValue() as UserPayload;
    this.api.saveUser(this.auth.requireToken(), payload).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (data) => {
        this.payload = data;
        this.modalOpen = false;
      },
      error: (err: Error) => {
        this.error = err.message || 'Salvataggio utente non riuscito.';
      }
    });
  }

  roleName(roleId: string): string {
    return this.payload.roles.find((role) => role.id === roleId)?.name || '—';
  }

  private load(): void {
    this.loading = true;
    this.api.users(this.auth.requireToken()).pipe(
      finalize(() => {
        this.loading = false;
      })
    ).subscribe({
      next: (data) => {
        this.payload = data;
      },
      error: (err: Error) => {
        this.error = err.message || 'Impossibile caricare gli utenti.';
      }
    });
  }
}
