import type { Routes } from '@angular/router';

import { authGuard, sinSesionGuard } from './core/guards/auth.guard';
import { sessionGuard } from './core/guards/session.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'tabs/inicio', pathMatch: 'full' },
  {
    path: 'login',
    canActivate: [sinSesionGuard],
    loadComponent: () => import('./pages/login/login.page').then(m => m.LoginPage)
  },
  {
    path: 'tabs',
    canActivate: [authGuard, sessionGuard],
    canActivateChild: [sessionGuard],
    loadComponent: () => import('./pages/tabs/tabs.page').then(m => m.TabsPage),
    children: [
      {
        path: 'inicio',
        loadComponent: () => import('./pages/inicio/inicio.page').then(m => m.InicioPage)
      },
      {
        path: 'retos',
        loadComponent: () => import('./pages/retos/retos.page').then(m => m.RetosPage)
      },
      {
        path: 'retos/:id',
        loadComponent: () => import('./pages/reto/reto.page').then(m => m.RetoPage)
      },
      {
        path: 'acerca',
        loadComponent: () => import('./pages/acerca/acerca.page').then(m => m.AcercaPage)
      },
      {
        path: 'robot',
        loadComponent: () => import('./pages/robot/robot.page').then(m => m.RobotPage)
      },
      {
        path: 'tienda',
        redirectTo: 'robot'
      },
      {
        path: 'perfil',
        loadComponent: () => import('./pages/perfil/perfil.page').then(m => m.PerfilPage)
      },
      {
        path: 'ajustes',
        loadComponent: () => import('./pages/ajustes/ajustes.page').then(m => m.AjustesPage)
      },
      {
        path: 'sesiones',
        loadComponent: () => import('./pages/sesiones/sesiones.page').then(m => m.SesionesPage)
      },
      { path: '', redirectTo: 'inicio', pathMatch: 'full' }
    ]
  },
  { path: '**', redirectTo: 'tabs/inicio' }
];