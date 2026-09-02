import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { PasswordRecoveryChoice } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  readonly form = this.fb.nonNullable.group({
    login: ['', [Validators.required]],
    password: ['', [Validators.required]]
  });

  readonly recoveryForm = this.fb.nonNullable.group({
    contact: ['', Validators.required],
    otp: ['', Validators.required]
  });

  loading = false;
  error = '';
  showPassword = false;
  recoveryChoices: PasswordRecoveryChoice[] = [];
  selectedChoice: PasswordRecoveryChoice | null = null;
  recoveryStep: 'login' | 'choice' | 'contact' | 'otp' | 'complete' = 'login';
  recoveryLoading = false;
  recoveryError = '';
  canResend = false;
  resendSeconds = 0;
  private resendTimer: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    if (this.auth.hasToken()) {
      this.router.navigate(['/dashboard']);
    }
    this.api.passwordRecoveryChoices().subscribe({
      next: (choices) => this.recoveryChoices = choices,
      error: () => this.recoveryChoices = []
    });
  }

  ngOnDestroy(): void {
    this.stopResendTimer();
  }

  openRecovery(): void {
    this.recoveryError = '';
    this.selectedChoice = this.recoveryChoices.length === 1 ? this.recoveryChoices[0] : null;
    this.recoveryStep = this.selectedChoice ? 'contact' : 'choice';
  }

  selectRecoveryChoice(choice: PasswordRecoveryChoice): void {
    this.selectedChoice = choice;
    this.recoveryError = '';
    this.recoveryStep = 'contact';
  }

  closeRecovery(): void {
    this.stopResendTimer();
    this.recoveryForm.reset({ contact: '', otp: '' });
    this.recoveryError = '';
    this.selectedChoice = null;
    this.recoveryStep = 'login';
  }

  requestRecovery(): void {
    if (!this.selectedChoice || this.recoveryForm.controls.contact.invalid || this.recoveryLoading) {
      this.recoveryForm.controls.contact.markAsTouched();
      return;
    }
    this.recoveryLoading = true;
    this.recoveryError = '';
    this.api.requestPasswordRecovery(this.selectedChoice, this.recoveryForm.controls.contact.value.trim()).pipe(
      finalize(() => this.recoveryLoading = false)
    ).subscribe({
      next: (response) => {
        this.recoveryStep = 'otp';
        this.startResendTimer(response.resendAfterSeconds ?? 30);
      },
      error: (err: Error) => this.recoveryError = err.message || 'Non è stato possibile inviare il codice.'
    });
  }

  private startResendTimer(seconds: number): void {
    this.stopResendTimer();
    this.resendSeconds = Math.max(0, seconds);
    this.canResend = this.resendSeconds === 0;
    if (this.canResend) {
      return;
    }
    this.resendTimer = setInterval(() => {
      this.resendSeconds--;
      if (this.resendSeconds <= 0) {
        this.stopResendTimer();
        this.canResend = true;
      }
    }, 1000);
  }

  private stopResendTimer(): void {
    if (this.resendTimer) {
      clearInterval(this.resendTimer);
      this.resendTimer = null;
    }
  }

  verifyRecovery(): void {
    if (!this.selectedChoice || this.recoveryForm.controls.otp.invalid || this.recoveryLoading) {
      this.recoveryForm.controls.otp.markAsTouched();
      return;
    }
    this.recoveryLoading = true;
    this.recoveryError = '';
    this.api.verifyPasswordRecovery(this.selectedChoice, this.recoveryForm.controls.otp.value.trim()).pipe(
      finalize(() => this.recoveryLoading = false)
    ).subscribe({
      next: () => this.recoveryStep = 'complete',
      error: (err: Error) => this.recoveryError = err.message || 'Il codice non è valido o è scaduto.'
    });
  }

  submit(): void {
    if (this.form.invalid || this.loading) {
      this.form.markAllAsTouched();
      this.error = 'Inserisci username o email e password.';
      return;
    }

    this.loading = true;
    this.error = '';
    const { login, password } = this.form.getRawValue();
    this.auth.login(login, password).pipe(
      finalize(() => {
        this.loading = false;
      })
    ).subscribe({
      next: () => {
        this.router.navigate([this.auth.mustChangePassword() ? '/cambio-password-obbligatorio' : '/dashboard']);
      },
      error: (err: Error) => {
        this.error = err.message || 'Accesso non riuscito.';
      }
    });
  }
}
