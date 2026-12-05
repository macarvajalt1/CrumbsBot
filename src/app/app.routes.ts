import type { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'robot', pathMatch: 'full' },
  {
    path: 'robot',
    loadComponent: () => import('./pages/robot/robot.page').then(m => m.RobotPage)
  }
];