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
  selector: 'app-profile',
  imports: [CommonModule, ReactiveFormsModule, RouterLink, TotpManagerComponent],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class ProfileComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  readonly personalForm = this.fb.nonNullable.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: ['']
  });

  readonly passwordForm = this.fb.nonNullable.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required]
  });

  readonly accessForm = this.fb.nonNullable.group({
    loginMethod: ['PASSWORD', Validators.required],
    currentPassword: ['', Validators.required]
  });

  payload: ProfilePayload | null = null;
  loading = true;
  busyAction = '';
  error = '';
  notice = '';
  activeTab: 'personal' | 'access' | 'credentials' | 'photo' = 'personal';
  photoPreview = '';
  pendingPhotoData = '';

  readonly loginMethods = [
    { value: 'PASSWORD', label: 'Password' },
    { value: 'EMAIL_OTP', label: 'Codice inviato via email' },
    { value: 'PASSWORD_EMAIL_OTP', label: 'Password + codice email (2FA)' },
    { value: 'PASSWORD_TOTP', label: 'Password + Authenticator (2FA)' }
  ];

  ngOnInit(): void {
    this.load();
  }

  setTab(tab: 'personal' | 'access' | 'credentials' | 'photo'): void {
    this.activeTab = tab;
    this.error = '';
    this.notice = '';
  }

  savePersonal(): void {
    if (this.personalForm.invalid || this.isBusy()) {
      this.personalForm.markAllAsTouched();
      return;
    }
    this.runAction(
      'personal',
      this.api.saveProfilePersonal(this.auth.requireToken(), this.personalForm.getRawValue())
    );
  }

  savePassword(): void {
    if (this.passwordForm.invalid || this.isBusy()) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    this.runAction(
      'password',
      this.api.saveProfilePassword(this.auth.requireToken(), this.passwordForm.getRawValue()),
      'Password aggiornata correttamente.'
    );
  }

  saveAccess(): void {
    if (this.accessForm.invalid || this.isBusy()) {
      this.accessForm.markAllAsTouched();
      return;
    }
    this.runAction(
      'access',
      this.api.saveProfileLoginMethod(this.auth.requireToken(), this.accessForm.getRawValue()),
      'Modalita di accesso aggiornata.'
    );
  }

  onTotpProfileChange(payload: ProfilePayload): void {
    this.applyPayload(payload);
    this.activeTab = 'access';
  }

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file) {
      return;
    }
    if (!file.type.startsWith('image/')) {
      this.error = 'Seleziona un file immagine valido.';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const value = typeof reader.result === 'string' ? reader.result : '';
      if (!value) {
        this.error = "Impossibile leggere l'immagine selezionata.";
        return;
      }
      this.pendingPhotoData = value;
      this.photoPreview = value;
      this.notice = 'Anteprima caricata. Salva per aggiornare la foto profilo.';
      this.error = '';
      this.activeTab = 'photo';
    };
    reader.readAsDataURL(file);
  }

  savePhoto(): void {
    if (!this.pendingPhotoData || this.isBusy()) {
      return;
    }
    this.runAction(
      'photo',
      this.api.saveProfilePhoto(this.auth.requireToken(), this.pendingPhotoData),
      'Foto profilo aggiornata.'
    );
  }

  isBusy(action = ''): boolean {
    return !!this.busyAction && (!action || this.busyAction === action);
  }

  private load(): void {
    this.loading = true;
    this.api.profile(this.auth.requireToken()).pipe(
      finalize(() => {
        this.loading = false;
      })
    ).subscribe({
      next: (payload) => {
        if (payload.token) {
          this.auth.replaceToken(payload.token);
        }
        this.applyPayload(payload);
      },
      error: (err: Error) => {
        this.error = err.message || 'Impossibile caricare il profilo.';
      }
    });
  }

  private runAction(
    action: string,
    request: ReturnType<ApiService['profile']>,
    successMessage = 'Profilo aggiornato correttamente.'
  ): void {
    this.busyAction = action;
    this.error = '';
    this.notice = '';
    request.pipe(
      finalize(() => {
        this.busyAction = '';
      })
    ).subscribe({
      next: (payload) => {
        this.applyPayload(payload);
        this.notice = successMessage;
        if (action === 'password') {
          this.passwordForm.reset({
            currentPassword: '',
            newPassword: '',
            confirmPassword: ''
          });
        }
        if (action === 'access') {
          this.accessForm.patchValue({ currentPassword: '' });
        }
        if (action === 'photo') {
          this.pendingPhotoData = '';
        }
      },
      error: (err: Error) => {
        this.error = err.message || 'Operazione non completata.';
      }
    });
  }

  private applyPayload(payload: ProfilePayload): void {
    this.payload = payload;
    this.personalForm.reset({
      firstName: payload.firstName,
      lastName: payload.lastName,
      email: payload.email,
      phone: payload.phone || ''
    });
    this.accessForm.reset({
      loginMethod: payload.loginMethod || 'PASSWORD',
      currentPassword: ''
    });
    this.photoPreview = payload.photoData || '';
    if (!this.pendingPhotoData) {
      this.pendingPhotoData = '';
    }
  }
}
