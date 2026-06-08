import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from './auth.service';

export const adminGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  
  const user = authService.getCurrentUser();

  if (user && user.rol === 'maestro') {
    return true;
  }

  // Si no es maestro, redirigir al dashboard home
  router.navigate(['/dashboard']);
  return false;
};
