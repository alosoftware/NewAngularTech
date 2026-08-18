import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { VersionsPayload } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-versions',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './versions.component.html',
  styleUrl: './versions.component.css'
})
export class VersionsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group({
    databaseVersion: ['', Validators.required],
    softwareVersion: ['', Validators.required],
    apiVersion: ['', Validators.required]
  });

  payload: VersionsPayload | null = null;
  loading = true;
  saving = false;
  error = '';

  ngOnInit(): void {
    this.load();
  }

  save(): void {
    if (this.form.invalid || this.saving) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    this.error = '';
    this.api.saveVersions(this.auth.requireToken(), this.form.getRawValue()).pipe(
      finalize(() => this.saving = false)
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
        this.auth.updateSystemVersions(payload);
      },
      error: (err: Error) => {
        this.error = err.message || 'Salvataggio versioni non riuscito.';
      }
    });
  }

  private load(): void {
    this.loading = true;
    this.api.versions(this.auth.requireToken()).pipe(
      finalize(() => this.loading = false)
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
        this.auth.updateSystemVersions(payload);
        this.form.reset({
          databaseVersion: payload.databaseVersion,
          softwareVersion: payload.softwareVersion,
          apiVersion: payload.apiVersion
        });
      },
      error: (err: Error) => {
        this.error = err.message || 'Impossibile caricare le versioni di sistema.';
      }
    });
  }
}
