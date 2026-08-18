import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { ApiKeyItem, ApiKeysPayload } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-api-keys',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './api-keys.component.html',
  styleUrl: './api-keys.component.css'
})
export class ApiKeysComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  readonly createForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    expiresAt: [''],
    canCreatePunches: [true]
  });

  readonly editForm = this.fb.nonNullable.group({
    id: [''],
    name: ['', Validators.required],
    expiresAt: [''],
    canCreatePunches: [true],
    isActive: [true]
  });

  payload: ApiKeysPayload = { items: [] };
  readonly apiExample = `{
  "employee_code": "AIA001",
  "direction": "IN",
  "occurred_at": "2026-07-28T08:30:00+02:00",
  "reference": "telefono-dipendente"
}`;
  filter = '';
  loading = true;
  saving = false;
  error = '';
  notice = '';
  modalOpen = false;
  selectedPlainKey = '';

  ngOnInit(): void {
    this.load();
  }

  filteredItems(): ApiKeyItem[] {
    const query = this.filter.trim().toLowerCase();
    const rows = [...this.payload.items].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    if (!query) {
      return rows;
    }
    return rows.filter((item) =>
      [item.name, item.keyPrefix, item.lastUsedIp, item.isActive ? 'attiva' : 'disattivata', item.canCreatePunches ? 'bollature' : 'nessuno']
        .join(' ')
        .toLowerCase()
        .includes(query)
    );
  }

  openEdit(item: ApiKeyItem): void {
    this.error = '';
    this.notice = '';
    this.selectedPlainKey = item.plainKey || '';
    this.editForm.reset({
      id: item.id,
      name: item.name,
      expiresAt: this.toLocalInput(item.expiresAt),
      canCreatePunches: item.canCreatePunches,
      isActive: item.isActive
    });
    this.modalOpen = true;
  }

  createKey(): void {
    if (this.createForm.invalid || this.saving) {
      this.createForm.markAllAsTouched();
      return;
    }

    this.saving = true;
    this.error = '';
    this.notice = '';
    this.api.saveApiKey(this.auth.requireToken(), this.createForm.getRawValue()).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (payload) => {
        this.applyPayload(payload);
        this.createForm.reset({
          name: '',
          expiresAt: '',
          canCreatePunches: true
        });
        this.notice = payload.generatedKey ? 'Nuova chiave generata correttamente.' : 'Chiave API salvata.';
      },
      error: (err: Error) => {
        this.error = err.message || 'Creazione chiave non riuscita.';
      }
    });
  }

  saveEdit(): void {
    if (this.editForm.invalid || this.saving) {
      this.editForm.markAllAsTouched();
      return;
    }

    this.saving = true;
    this.error = '';
    this.notice = '';
    this.api.saveApiKey(this.auth.requireToken(), this.editForm.getRawValue()).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (payload) => {
        this.applyPayload(payload);
        this.modalOpen = false;
        this.notice = 'Chiave API aggiornata.';
      },
      error: (err: Error) => {
        this.error = err.message || 'Aggiornamento chiave non riuscito.';
      }
    });
  }

  regenerateCurrent(): void {
    const id = this.editForm.value.id || '';
    if (!id || this.saving) {
      return;
    }
    if (typeof window !== 'undefined' && !window.confirm('La chiave attuale verrà revocata. Continuare con la rigenerazione?')) {
      return;
    }

    this.saving = true;
    this.error = '';
    this.notice = '';
    this.api.regenerateApiKey(this.auth.requireToken(), id).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (payload) => {
        this.applyPayload(payload);
        this.modalOpen = false;
        this.notice = payload.generatedKey ? 'Chiave API rigenerata. Copia subito il nuovo valore.' : 'Chiave API rigenerata.';
      },
      error: (err: Error) => {
        this.error = err.message || 'Rigenerazione chiave non riuscita.';
      }
    });
  }

  deleteCurrent(): void {
    const id = this.editForm.value.id || '';
    if (!id || this.saving) {
      return;
    }
    if (typeof window !== 'undefined' && !window.confirm('La chiave verrà eliminata definitivamente. Continuare?')) {
      return;
    }

    this.saving = true;
    this.error = '';
    this.notice = '';
    this.api.deleteApiKey(this.auth.requireToken(), id).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (payload) => {
        this.applyPayload(payload);
        this.modalOpen = false;
        this.notice = 'Chiave API eliminata.';
      },
      error: (err: Error) => {
        this.error = err.message || 'Eliminazione chiave non riuscita.';
      }
    });
  }

  async copyValue(value: string): Promise<void> {
    if (!value) {
      return;
    }
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      }
      this.notice = 'Valore copiato negli appunti.';
      this.error = '';
    } catch {
      this.error = 'Copia negli appunti non riuscita.';
    }
  }

  formatDate(value: string): string {
    if (!value) {
      return '—';
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value;
    }
    return new Intl.DateTimeFormat('it-IT', { dateStyle: 'short', timeStyle: 'short' }).format(date);
  }

  private load(): void {
    this.loading = true;
    this.api.apiKeys(this.auth.requireToken()).pipe(
      finalize(() => {
        this.loading = false;
      })
    ).subscribe({
      next: (payload) => {
        this.applyPayload(payload);
      },
      error: (err: Error) => {
        this.error = err.message || 'Impossibile caricare le chiavi API.';
      }
    });
  }

  private applyPayload(payload: ApiKeysPayload): void {
    this.payload = payload;
    this.selectedPlainKey = '';
  }

  private toLocalInput(value: string): string {
    return (value || '').slice(0, 16);
  }
}
