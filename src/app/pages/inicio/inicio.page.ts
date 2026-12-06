import { Component, inject } from '@angular/core';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';

import { AppInfoService } from '../../core/services/app-info.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-inicio',
  standalone: true,
  host: { class: 'ion-page' },
  imports: [IonHeader, IonToolbar, IonTitle, IonContent],
  styles: [`.logo { width: 72px; height: 72px; object-fit: contain; display: block; margin: 8px auto; }`],
  template: `
    <ion-header>
      <ion-toolbar><ion-title>{{ info.datos().nombre }}</ion-title></ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <img class="logo" [src]="info.datos().logo" alt="Logo" />
      <h2>Hola, {{ auth.usuario()?.email }}</h2>
      <p>Aquí va tu progreso y tu robot.</p>
    </ion-content>
  `
})
export class InicioPage {
  auth = inject(AuthService);
  info = inject(AppInfoService);
}