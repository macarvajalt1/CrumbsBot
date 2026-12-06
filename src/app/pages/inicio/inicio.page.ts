import { Component, inject } from '@angular/core';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-inicio',
  standalone: true,
  host: { class: 'ion-page' },
  imports: [IonHeader, IonToolbar, IonTitle, IonContent],
  template: `
    <ion-header>
      <ion-toolbar><ion-title>Inicio</ion-title></ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <h2>Hola, {{ auth.usuario()?.email }}</h2>
      <p>Aquí va tu progreso y tu robot.</p>
    </ion-content>
  `
})
export class InicioPage {
  auth = inject(AuthService);
}