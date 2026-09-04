import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import QRCode from 'qrcode';
import { ProfilePayload, TotpSetupPayload } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-totp-manager',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './totp-manager.component.html',
  styleUrl: './totp-manager.component.css'
})
export class TotpManagerComponent {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  @Input({ required: true }) profile!: ProfilePayload;
  @Output() readonly profileChange = new EventEmitter<ProfilePayload>();

  readonly startForm = this.fb.nonNullable.group({
    currentPassword: ['', Validators.required]
  });

  readonly confirmForm = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]]
  });

  readonly disableForm = this.fb.nonNullable.group({
    currentPassword: ['', Validators.required],
    code: ['', Validators.required]
  });

  setup: TotpSetupPayload | null = null;
  recoveryCodes: string[] = [];
  qrCodeDataUrl = '';
  qrCodeError = '';
  busy: 'start' | 'confirm' | 'disable' | null = null;
  error = '';
  notice = '';

  start(): void {
    if (this.startForm.invalid || this.busy) {
      this.startForm.markAllAsTouched();
      return;
    }
    this.resetMessages();
    this.qrCodeDataUrl = '';
    this.qrCodeError = '';
    this.busy = 'start';
    this.api.beginTotpSetup(
      this.auth.requireToken(),
      this.startForm.controls.currentPassword.value
    ).pipe(
      finalize(() => {
        this.busy = null;
      })
    ).subscribe({
      next: (setup) => {
        this.setup = setup;
        this.recoveryCodes = [];
        this.confirmForm.reset();
        this.notice = 'Associazione avviata. Aggiungi il codice segreto nell’app Authenticator e conferma il codice generato.';
        void this.generateQrCode(setup.otpauthUri);
      },
      error: (err: Error) => {
        this.error = err.message || 'Avvio associazione Authenticator non riuscito.';
      }
    });
  }

  confirm(): void {
    if (this.confirmForm.invalid || this.busy || !this.setup) {
      this.confirmForm.markAllAsTouched();
      return;
    }
    this.resetMessages();
    this.busy = 'confirm';
    this.api.confirmTotpSetup(
      this.auth.requireToken(),
      this.confirmForm.controls.code.value
    ).pipe(
      finalize(() => {
        this.busy = null;
      })
    ).subscribe({
      next: (result) => {
        const updatedProfile = { ...this.profile, totpReady: result.totpReady };
        this.profile = updatedProfile;
        this.setup = null;
        this.qrCodeDataUrl = '';
        this.qrCodeError = '';
        this.recoveryCodes = result.recoveryCodes;
        this.startForm.reset();
        this.confirmForm.reset();
        this.notice = 'Authenticator associato correttamente. Salva subito i codici di recupero.';
        this.profileChange.emit(updatedProfile);
      },
      error: (err: Error) => {
        this.error = err.message || 'Verifica del codice Authenticator non riuscita.';
      }
    });
  }

  disable(): void {
    if (this.disableForm.invalid || this.busy) {
      this.disableForm.markAllAsTouched();
      return;
    }
    this.resetMessages();
    this.busy = 'disable';
    const values = this.disableForm.getRawValue();
    this.api.disableTotp(this.auth.requireToken(), values.currentPassword, values.code).pipe(
      finalize(() => {
        this.busy = null;
      })
    ).subscribe({
      next: (profile) => {
        this.profile = profile;
        this.setup = null;
        this.qrCodeDataUrl = '';
        this.qrCodeError = '';
        this.recoveryCodes = [];
        this.disableForm.reset();
        this.notice = 'Authenticator disassociato. La modalità di accesso è stata riportata a Password.';
        this.profileChange.emit(profile);
      },
      error: (err: Error) => {
        this.error = err.message || 'Disassociazione Authenticator non riuscita.';
      }
    });
  }

  downloadRecoveryCodes(): void {
    if (!this.recoveryCodes.length) {
      return;
    }
    const content = [
      'NewTech - Codici di recupero 2FA',
      'Ogni codice può essere usato una sola volta.',
      '',
      ...this.recoveryCodes
    ].join('\n');
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'newtech-codici-recupero-2fa.txt';
    link.click();
    URL.revokeObjectURL(url);
  }

  private resetMessages(): void {
    this.error = '';
    this.notice = '';
  }

  private async generateQrCode(otpauthUri: string): Promise<void> {
    try {
      this.qrCodeDataUrl = await QRCode.toDataURL(otpauthUri, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: 256,
        color: {
          dark: '#111827',
          light: '#ffffff'
        }
      });
    } catch {
      this.qrCodeDataUrl = '';
      this.qrCodeError = 'Impossibile generare il QR code. Usa il codice segreto manuale.';
    }
  }
}
