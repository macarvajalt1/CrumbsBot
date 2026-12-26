import { Component, inject } from '@angular/core';
import {
  IonBackButton, IonButton, IonButtons, IonContent, IonHeader,
  IonItem, IonLabel, IonList, IonTitle, IonToolbar
} from '@ionic/angular';

import { AppInfoService } from '../../core/services/app-info.service';

@Component({
  selector: 'app-acerca',
  standalone: true,
  host: { class: 'ion-page' },
  imports: [
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton, IonButton,
    IonList, IonItem, IonLabel
  ],
  styles: [`
    .cabecera { text-align: center; margin: 16px 0; }
    .logo { width: 96px; height: 96px; object-fit: contain; }
    a { color: var(--ion-color-primary); }
  `],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button defaultHref="/tabs/ajustes"></ion-back-button></ion-buttons>
        <ion-title>Acerca de la app</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
        <div class="cabecera">
          <img class="logo" [src]="info.datos().logo" alt="Logo de la app" />
          <h1>{{ info.datos().nombre }}</h1>
          <p>{{ info.datos().lema }}</p>
        </div>

        <ion-list>
          <ion-item>
            <ion-label>
              <p>Contacto</p>
              <h2>{{ info.datos().contactoNombre }}</h2>
            </ion-label>
          </ion-item>
          <ion-item>
            <ion-label>
              <p>Correo</p>
              <h2><a [href]="'mailto:' + info.datos().contactoCorreo">{{ info.datos().contactoCorreo }}</a></h2>
            </ion-label>
          </ion-item>
        </ion-list>

        <ion-button expand="block" fill="outline" class="ion-margin-top"
          href="https://crumbsbot-paginaof.vercel.app/" target="_blank">
          Ver página oficial
        </ion-button>
    </ion-content>
  `
})
export class AcercaPage {
  readonly info = inject(AppInfoService);
}
