import type { Routes } from '@angular/router';

import { authGuard, sinSesionGuard } from './core/guards/auth.guard';
import { sessionGuard } from './core/guards/session.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'robot', pathMatch: 'full' },
  {
    path: 'login',
    canActivate: [sinSesionGuard],
    loadComponent: () => import('./pages/login/login.page').then(m => m.LoginPage)
  },
  {
    path: 'robot',
    canActivate: [authGuard, sessionGuard], // primero identidad, luego tiempo de sesión
    loadComponent: () => import('./pages/robot/robot.page').then(m => m.RobotPage)
  },
  { path: '**', redirectTo: 'robot' }
];
