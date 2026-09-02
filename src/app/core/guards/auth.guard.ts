import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.hasToken()) {
    if (auth.mustChangePassword() && state.url !== '/cambio-password-obbligatorio') {
      return router.createUrlTree(['/cambio-password-obbligatorio']);
    }
    return true;
  }
  router.navigate(['/login']);
  return false;
};
