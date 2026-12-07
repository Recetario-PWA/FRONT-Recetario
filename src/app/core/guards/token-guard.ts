import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../services/auth';
import { inject } from '@angular/core';
import { map } from 'rxjs';

// Protege las pantallas que requieren sesión (favoritos, editar perfil).
// Si no hay sesión, manda al login.
export const tokenGuard: CanActivateFn = (route, state) => {
  const authService = inject(Auth);
  const router = inject(Router);

  return authService.checkSession().pipe(
    map(isAuth => isAuth ? true : router.createUrlTree(['/auth/login']))
  );
};
