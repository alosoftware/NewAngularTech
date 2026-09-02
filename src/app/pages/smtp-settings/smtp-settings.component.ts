import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { finalize } from 'rxjs';
import { CommunicationChannelsSettings } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { StandardToggleComponent } from '../../shared/components/standard-toggle/standard-toggle.component';

type CommunicationChannel = 'email' | 'sms' | 'whatsapp';

@Component({
  selector: 'app-smtp-settings',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    StandardToggleComponent
  ],
  templateUrl: './smtp-settings.component.html',
  styleUrl: './smtp-settings.component.css'
})
export class SmtpSettingsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  readonly emailForm = this.fb.nonNullable.group({
    enabled: [false],
    host: [''],
    port: [587, [Validators.required, Validators.min(1), Validators.max(65535)]],
    username: [''],
    password: [''],
    tls: [true]
  });

  readonly testEmailForm = this.fb.nonNullable.group({
    recipient: ['', [Validators.required, Validators.email]]
  });

  readonly smsForm = this.fb.nonNullable.group({
    enabled: [false],
    authKey: [''],
    authSecret: [''],
    sender: [''],
    phoneField: ['']
  });

  readonly testSmsForm = this.fb.nonNullable.group({
    recipient: ['', [Validators.required, Validators.pattern(/^\+?[0-9 ()-]{7,24}$/)]],
    message: ['', [Validators.required, Validators.maxLength(160)]]
  });

  activeTab: CommunicationChannel = 'email';
  loading = true;
  savingChannel: CommunicationChannel | null = null;
  sendingTestEmail = false;
  sendingTestSms = false;
  pageError = '';
  formError = '';
  notice = '';
  passwordConfigured = false;
  authKeyConfigured = false;
  authSecretConfigured = false;

  ngOnInit(): void {
    this.emailForm.controls.enabled.valueChanges.subscribe(() => this.syncEmailValidators());
    this.smsForm.controls.enabled.valueChanges.subscribe(() => this.syncSmsValidators());
    this.load();
  }

  selectTab(channel: CommunicationChannel): void {
    this.activeTab = channel;
    this.formError = '';
    this.notice = '';
  }

  onTabKeydown(event: KeyboardEvent, channel: CommunicationChannel): void {
    const channels: CommunicationChannel[] = ['email', 'sms', 'whatsapp'];
    const currentIndex = channels.indexOf(channel);
    let nextIndex = currentIndex;

    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % channels.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + channels.length) % channels.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = channels.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    this.selectTab(channels[nextIndex]);
    setTimeout(() => document.getElementById(`${channels[nextIndex]}-tab`)?.focus());
  }

  saveEmail(): void {
    this.syncEmailValidators();
    if (this.emailForm.invalid || this.savingChannel !== null || this.sendingTestEmail || this.sendingTestSms) {
      this.showValidationError('email', this.emailForm);
      return;
    }

    this.saveChannel('email', this.emailForm.getRawValue());
  }

  saveSms(): void {
    this.syncSmsValidators();
    if (this.smsForm.invalid || this.savingChannel !== null || this.sendingTestSms) {
      this.showValidationError('sms', this.smsForm);
      return;
    }

    this.saveChannel('sms', this.smsForm.getRawValue());
  }

  sendTestEmail(): void {
    if (this.testEmailForm.invalid || this.savingChannel !== null || this.sendingTestEmail || this.sendingTestSms) {
      this.testEmailForm.markAllAsTouched();
      this.formError = 'Inserisci un indirizzo email destinatario valido.';
      setTimeout(() => document.getElementById('test-email-recipient')?.focus());
      return;
    }

    this.sendingTestEmail = true;
    this.pageError = '';
    this.formError = '';
    this.notice = '';
    const recipient = this.testEmailForm.controls.recipient.value.trim();
    this.api.sendCommunicationTestEmail(this.auth.requireToken(), recipient).pipe(
      finalize(() => {
        this.sendingTestEmail = false;
      })
    ).subscribe({
      next: (response) => {
        this.applyPayload(response);
        this.activeTab = 'email';
        this.notice = response.message || `Email di test inviata a ${recipient}.`;
      },
      error: (err: Error) => {
        this.formError = err.message || "Invio dell'email di test non riuscito.";
      }
    });
  }

  sendTestSms(): void {
    if (this.testSmsForm.invalid || this.savingChannel !== null || this.sendingTestSms || this.sendingTestEmail) {
      this.testSmsForm.markAllAsTouched();
      this.formError = 'Inserisci un numero di cellulare valido e il testo dell\'SMS.';
      setTimeout(() => {
        const form = document.getElementById('test-sms-form');
        (form?.querySelector('.ng-invalid') as HTMLElement | null)?.focus();
      });
      return;
    }

    this.sendingTestSms = true;
    this.pageError = '';
    this.formError = '';
    this.notice = '';
    const recipient = this.testSmsForm.controls.recipient.value.trim();
    const message = this.testSmsForm.controls.message.value.trim();
    this.api.sendCommunicationTestSms(this.auth.requireToken(), recipient, message).pipe(
      finalize(() => {
        this.sendingTestSms = false;
      })
    ).subscribe({
      next: (response) => {
        this.applyPayload(response);
        this.activeTab = 'sms';
        this.notice = response.message || `SMS di test inviato a ${recipient}.`;
      },
      error: (err: Error) => {
        this.formError = err.message || "Invio dell'SMS di test non riuscito.";
      }
    });
  }

  private saveChannel(channel: 'email' | 'sms', payload: Record<string, unknown>): void {
    this.savingChannel = channel;
    this.pageError = '';
    this.formError = '';
    this.notice = '';
    this.api.saveCommunicationChannel(this.auth.requireToken(), channel, payload).pipe(
      finalize(() => {
        this.savingChannel = null;
      })
    ).subscribe({
      next: (response) => {
        this.applyPayload(response);
        this.activeTab = channel;
        this.notice = response.message || `Configurazione del canale ${channel === 'email' ? 'email' : 'SMS'} salvata.`;
      },
      error: (err: Error) => {
        this.formError = err.message || `Salvataggio del canale ${channel === 'email' ? 'email' : 'SMS'} non riuscito.`;
      }
    });
  }

  private load(): void {
    this.loading = true;
    this.pageError = '';
    this.api.communicationChannels(this.auth.requireToken()).pipe(
      finalize(() => {
        this.loading = false;
      })
    ).subscribe({
      next: (payload) => this.applyPayload(payload),
      error: (err: Error) => {
        this.pageError = err.message || 'Impossibile caricare la configurazione dei canali di comunicazione.';
      }
    });
  }

  private applyPayload(payload: CommunicationChannelsSettings): void {
    this.passwordConfigured = !!payload.email.passwordConfigured;
    this.authKeyConfigured = !!payload.sms.authKeyConfigured;
    this.authSecretConfigured = !!payload.sms.authSecretConfigured;

    this.emailForm.reset({
      enabled: !!payload.email.enabled,
      host: payload.email.host || '',
      port: payload.email.port || 587,
      username: payload.email.username || '',
      password: '',
      tls: payload.email.tls !== false
    });
    this.smsForm.reset({
      enabled: !!payload.sms.enabled,
      authKey: '',
      authSecret: '',
      sender: payload.sms.sender || '',
      phoneField: payload.sms.phoneField || ''
    });
    this.syncEmailValidators();
    this.syncSmsValidators();
  }

  private syncEmailValidators(): void {
    const requiredWhenEnabled = this.emailForm.controls.enabled.value ? [Validators.required] : [];
    this.emailForm.controls.host.setValidators(requiredWhenEnabled);
    this.emailForm.controls.username.setValidators(requiredWhenEnabled);
    this.emailForm.controls.host.updateValueAndValidity({ emitEvent: false });
    this.emailForm.controls.username.updateValueAndValidity({ emitEvent: false });
  }

  private syncSmsValidators(): void {
    const enabled = this.smsForm.controls.enabled.value;
    this.smsForm.controls.phoneField.setValidators(enabled ? [Validators.required] : []);
    this.smsForm.controls.authKey.setValidators(enabled && !this.authKeyConfigured ? [Validators.required] : []);
    this.smsForm.controls.authSecret.setValidators(enabled && !this.authSecretConfigured ? [Validators.required] : []);
    this.smsForm.controls.phoneField.updateValueAndValidity({ emitEvent: false });
    this.smsForm.controls.authKey.updateValueAndValidity({ emitEvent: false });
    this.smsForm.controls.authSecret.updateValueAndValidity({ emitEvent: false });
  }

  private showValidationError(
    channel: 'email' | 'sms',
    form: { markAllAsTouched: () => void }
  ): void {
    form.markAllAsTouched();
    this.activeTab = channel;
    this.formError = 'Controlla i campi evidenziati prima di salvare.';
    setTimeout(() => {
      const panel = document.getElementById(`${channel}-panel`);
      (panel?.querySelector('.ng-invalid') as HTMLElement | null)?.focus();
    });
  }
}
