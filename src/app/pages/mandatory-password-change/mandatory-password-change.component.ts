import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize, switchMap } from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-mandatory-password-change',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './mandatory-password-change.component.html',
  styleUrl: './mandatory-password-change.component.css'
})
export class MandatoryPasswordChangeComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly form = this.fb.nonNullable.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(40)]],
    confirmPassword: ['', Validators.required]
  });
  loading = false;
  error = '';
  show = { current: false, next: false, confirm: false };

  get requirements() {
    const value = this.form.controls.newPassword.value;
    const categories = [/[A-Z]/, /[a-z]/, /[0-9]/, /[|!?$%&/()^*\[\]@#<>{}_]/].filter((rule) => rule.test(value)).length;
    return {
      length: value.length >= 8 && value.length <= 40,
      categories: categories >= 3,
      matches: !!value && value === this.form.controls.confirmPassword.value
    };
  }

  submit(): void {
    if (this.form.invalid || !this.requirements.length || !this.requirements.categories || !this.requirements.matches || this.loading) {
      this.form.markAllAsTouched();
      this.error = 'Controlla i requisiti della nuova password.';
      return;
    }
    this.loading = true;
    this.error = '';
    this.api.saveProfilePassword(this.auth.requireToken(), this.form.getRawValue()).pipe(
      switchMap((payload) => {
        if (!payload.token) throw new Error('Il server non ha restituito la nuova sessione.');
        return this.api.session(payload.token).pipe(switchMap((shell) => {
          this.auth.completePasswordChange(payload.token!, shell);
          return this.router.navigateByUrl(this.auth.firstAuthorizedRoute());
        }));
      }),
      finalize(() => this.loading = false)
    ).subscribe({
      next: () => this.form.reset(),
      error: (err: Error) => this.error = err.message || 'Cambio password non completato.'
    });
  }

  logout(): void {
    this.auth.logout().subscribe(() => this.router.navigate(['/login']));
  }
}
