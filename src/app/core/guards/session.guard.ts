import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';

import { AuthService } from '../services/auth.service';
import { SessionService } from '../services/session.service';

export const sessionGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const sesiones = inject(SessionService);
  const router = inject(Router);

  await auth.esperarListo();
  if (!(await auth.sesionVigente())) {
    await auth.cerrarSesion();
    return router.createUrlTree(['/login'], { queryParams: { motivo: 'expirada' } });
  }

  if (!(await sesiones.esSesionActualActiva())) {
    await auth.cerrarSesion();
    return router.createUrlTree(['/login'], { queryParams: { motivo: 'cerrada' } });
  }

  return true;
};
