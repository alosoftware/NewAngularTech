import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ProfilePayload } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { TotpManagerComponent } from '../../shared/totp-manager/totp-manager.component';

@Component({
  selector: 'app-auth-settings',
  imports: [CommonModule, ReactiveFormsModule, RouterLink, TotpManagerComponent],
  templateUrl: './auth-settings.component.html',
  styleUrl: './auth-settings.component.css'
})
export class AuthSettingsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group({
    loginMethod: ['PASSWORD', Validators.required],
    currentPassword: ['', Validators.required]
  });

  payload: ProfilePayload | null = null;
  loading = true;
  saving = false;
  error = '';
  notice = '';

  readonly loginMethods = [
    { value: 'PASSWORD', label: 'Password' },
    { value: 'EMAIL_OTP', label: 'Codice inviato via email' },
    { value: 'PASSWORD_EMAIL_OTP', label: 'Password + codice email (2FA)' },
    { value: 'PASSWORD_TOTP', label: 'Password + Authenticator (2FA)' }
  ];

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
    this.api.saveProfileLoginMethod(this.auth.requireToken(), this.form.getRawValue()).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
        this.form.reset({
          loginMethod: payload.loginMethod || 'PASSWORD',
          currentPassword: ''
        });
        this.notice = 'Modalita di accesso aggiornata.';
      },
      error: (err: Error) => {
        this.error = err.message || 'Aggiornamento autenticazione non riuscito.';
      }
    });
  }

  onTotpProfileChange(payload: ProfilePayload): void {
    this.payload = payload;
    this.form.reset({
      loginMethod: payload.loginMethod || 'PASSWORD',
      currentPassword: ''
    });
  }

  private load(): void {
    this.loading = true;
    this.api.profile(this.auth.requireToken()).pipe(
      finalize(() => {
        this.loading = false;
      })
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
        this.form.reset({
          loginMethod: payload.loginMethod || 'PASSWORD',
          currentPassword: ''
        });
      },
      error: (err: Error) => {
        this.error = err.message || 'Impossibile caricare le impostazioni di autenticazione.';
      }
    });
  }
}
