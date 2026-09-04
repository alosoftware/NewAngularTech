import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { PasswordRecoveryChoice, SecondFactorChallenge } from '../../core/models/portal.models';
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

  readonly secondFactorForm = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.minLength(6)]]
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
  secondFactorChallenge: SecondFactorChallenge | null = null;
  secondFactorLoading = false;
  secondFactorError = '';
  secondFactorMessage = '';
  secondFactorCanResend = false;
  secondFactorResendSeconds = 0;
  private secondFactorResendTimer: ReturnType<typeof setInterval> | null = null;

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
    this.stopSecondFactorResendTimer();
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
      next: (result) => {
        if ('requiresSecondFactor' in result && result.requiresSecondFactor) {
          this.secondFactorChallenge = result;
          this.form.controls.password.reset();
          this.secondFactorForm.reset({ code: '' });
          this.startSecondFactorResendTimer(this.isEmailSecondFactor ? 30 : 0);
          return;
        }
        this.navigateAfterLogin();
      },
      error: (err: Error) => {
        this.error = err.message || 'Accesso non riuscito.';
      }
    });
  }

  get isEmailSecondFactor(): boolean {
    return this.secondFactorChallenge?.method === 'EMAIL_OTP'
      || this.secondFactorChallenge?.method === 'PASSWORD_EMAIL_OTP';
  }

  submitSecondFactor(): void {
    const challenge = this.secondFactorChallenge;
    if (!challenge || this.secondFactorForm.invalid || this.secondFactorLoading) {
      this.secondFactorForm.markAllAsTouched();
      this.secondFactorError = 'Inserisci il codice di verifica.';
      return;
    }

    this.secondFactorLoading = true;
    this.secondFactorError = '';
    this.secondFactorMessage = '';
    this.auth.verifySecondFactor(challenge.challengeToken, this.secondFactorForm.controls.code.value.trim()).pipe(
      finalize(() => this.secondFactorLoading = false)
    ).subscribe({
      next: () => this.navigateAfterLogin(),
      error: (err: Error) => {
        this.secondFactorError = err.message || 'Il codice non è valido o è scaduto.';
      }
    });
  }

  resendSecondFactor(): void {
    const challenge = this.secondFactorChallenge;
    if (!challenge || !this.isEmailSecondFactor || !this.secondFactorCanResend || this.secondFactorLoading) {
      return;
    }

    this.secondFactorLoading = true;
    this.secondFactorError = '';
    this.secondFactorMessage = '';
    this.auth.resendSecondFactor(challenge.challengeToken).pipe(
      finalize(() => this.secondFactorLoading = false)
    ).subscribe({
      next: (updatedChallenge) => {
        this.secondFactorChallenge = updatedChallenge;
        this.secondFactorMessage = 'Nuovo codice inviato.';
        this.startSecondFactorResendTimer(30);
      },
      error: (err: Error) => {
        this.secondFactorError = err.message || 'Non è stato possibile inviare un nuovo codice.';
      }
    });
  }

  cancelSecondFactor(): void {
    this.stopSecondFactorResendTimer();
    this.secondFactorChallenge = null;
    this.secondFactorForm.reset({ code: '' });
    this.form.controls.password.reset();
    this.secondFactorError = '';
    this.secondFactorMessage = '';
  }

  private startSecondFactorResendTimer(seconds: number): void {
    this.stopSecondFactorResendTimer();
    this.secondFactorResendSeconds = Math.max(0, seconds);
    this.secondFactorCanResend = this.secondFactorResendSeconds === 0;
    if (this.secondFactorCanResend) {
      return;
    }
    this.secondFactorResendTimer = setInterval(() => {
      this.secondFactorResendSeconds--;
      if (this.secondFactorResendSeconds <= 0) {
        this.stopSecondFactorResendTimer();
        this.secondFactorCanResend = true;
      }
    }, 1000);
  }

  private stopSecondFactorResendTimer(): void {
    if (this.secondFactorResendTimer) {
      clearInterval(this.secondFactorResendTimer);
      this.secondFactorResendTimer = null;
    }
  }

  private navigateAfterLogin(): void {
    this.router.navigate([this.auth.mustChangePassword() ? '/cambio-password-obbligatorio' : '/dashboard']);
  }
}
