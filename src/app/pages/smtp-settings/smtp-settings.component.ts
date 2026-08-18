import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { SmtpSettings } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-smtp-settings',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './smtp-settings.component.html',
  styleUrl: './smtp-settings.component.css'
})
export class SmtpSettingsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  readonly shell = this.auth.shell;
  readonly form = this.fb.nonNullable.group({
    host: ['', Validators.required],
    port: [587, Validators.required],
    encryption: ['STARTTLS', Validators.required],
    username: [''],
    password: [''],
    fromEmail: ['', [Validators.required, Validators.email]],
    fromName: [''],
    replyTo: [''],
    isEnabled: [false]
  });

  loading = true;
  saving = false;
  error = '';
  notice = '';
  passwordConfigured = false;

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
    this.notice = '';
    this.api.saveSmtp(this.auth.requireToken(), this.form.getRawValue()).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (payload) => {
        this.applyPayload(payload);
        this.notice = payload.message || 'Configurazione SMTP salvata.';
      },
      error: (err: Error) => {
        this.error = err.message || 'Salvataggio SMTP non riuscito.';
      }
    });
  }

  sendTest(): void {
    if (this.saving) {
      return;
    }
    this.saving = true;
    this.error = '';
    this.notice = '';
    this.api.testSmtp(this.auth.requireToken()).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (payload) => {
        this.applyPayload(payload);
        this.notice = payload.message || 'Configurazione verificata.';
      },
      error: (err: Error) => {
        this.error = err.message || 'Invio prova SMTP non riuscito.';
      }
    });
  }

  private load(): void {
    this.loading = true;
    this.api.smtp(this.auth.requireToken()).pipe(
      finalize(() => {
        this.loading = false;
      })
    ).subscribe({
      next: (payload) => {
        this.applyPayload(payload);
      },
      error: (err: Error) => {
        this.error = err.message || 'Impossibile caricare la configurazione SMTP.';
      }
    });
  }

  private applyPayload(payload: SmtpSettings): void {
    this.passwordConfigured = !!payload.passwordConfigured;
    this.form.reset({
      host: payload.host || '',
      port: payload.port || 587,
      encryption: payload.encryption || 'STARTTLS',
      username: payload.username || '',
      password: '',
      fromEmail: payload.fromEmail || '',
      fromName: payload.fromName || '',
      replyTo: payload.replyTo || '',
      isEnabled: !!payload.isEnabled
    });
  }

  currentUserEmail(): string {
    return this.shell()?.user.email || 'utente corrente';
  }
}
