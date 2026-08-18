import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { Organization } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-organizations',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './organizations.component.html',
  styleUrl: './organizations.component.css'
})
export class OrganizationsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group({
    id: [''],
    name: ['', Validators.required],
    vatNumber: [''],
    email: [''],
    isActive: [true]
  });

  rows: Organization[] = [];
  filter = '';
  loading = true;
  saving = false;
  error = '';
  modalOpen = false;

  ngOnInit(): void {
    this.load();
  }

  filteredRows(): Organization[] {
    const query = this.filter.trim().toLowerCase();
    if (!query) {
      return this.rows;
    }
    return this.rows.filter((item) =>
      [item.name, item.vatNumber, item.email].join(' ').toLowerCase().includes(query)
    );
  }

  openNew(): void {
    this.form.reset({ id: '', name: '', vatNumber: '', email: '', isActive: true });
    this.modalOpen = true;
  }

  openEdit(row: Organization): void {
    this.form.reset({
      id: row.id || '',
      name: row.name,
      vatNumber: row.vatNumber,
      email: row.email,
      isActive: row.isActive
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
    this.api.saveOrganization(this.auth.requireToken(), this.form.getRawValue()).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (rows) => {
        this.rows = rows;
        this.modalOpen = false;
      },
      error: (err: Error) => {
        this.error = err.message || 'Salvataggio non riuscito.';
      }
    });
  }

  private load(): void {
    this.loading = true;
    this.api.organizations(this.auth.requireToken()).pipe(
      finalize(() => {
        this.loading = false;
      })
    ).subscribe({
      next: (rows) => {
        this.rows = rows;
      },
      error: (err: Error) => {
        this.error = err.message || 'Impossibile caricare le organizzazioni.';
      }
    });
  }
}
