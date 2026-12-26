import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';

import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  await auth.esperarListo();
  return auth.usuario() ? true : router.createUrlTree(['/login']);
};

export const sinSesionGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  await auth.esperarListo();
  return auth.usuario() ? router.createUrlTree(['/tabs/inicio']) : true;
};