import { Component, inject, signal } from '@angular/core';
import {
  IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonInput,
  IonItem, IonLabel, IonList, IonTitle, IonToolbar
} from '@ionic/angular';

import type { AppInfo } from '../../core/models/app-info';
import { AppInfoService } from '../../core/services/app-info.service';

@Component({
  selector: 'app-acerca',
  standalone: true,
  host: { class: 'ion-page' },
  imports: [
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton, IonButton,
    IonList, IonItem, IonLabel, IonInput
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
      @if (!editando()) {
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
          <ion-item>
            <ion-label>
              <p>Teléfono</p>
              <h2>{{ info.datos().contactoTelefono }}</h2>
            </ion-label>
          </ion-item>
        </ion-list>

        <ion-button expand="block" class="ion-margin-top" (click)="editar()">Editar datos</ion-button>
      } @else {
        <ion-list>
          <ion-item>
            <ion-input label="Nombre de la app" labelPlacement="stacked"
              [value]="borrador.nombre" (ionInput)="cambiar('nombre', $event)"></ion-input>
          </ion-item>
          <ion-item>
            <ion-input label="Lema" labelPlacement="stacked"
              [value]="borrador.lema" (ionInput)="cambiar('lema', $event)"></ion-input>
          </ion-item>
          <ion-item>
            <ion-input label="Logo (ruta o URL)" labelPlacement="stacked"
              [value]="borrador.logo" (ionInput)="cambiar('logo', $event)"></ion-input>
          </ion-item>
          <ion-item>
            <ion-input label="Nombre del contacto" labelPlacement="stacked"
              [value]="borrador.contactoNombre" (ionInput)="cambiar('contactoNombre', $event)"></ion-input>
          </ion-item>
          <ion-item>
            <ion-input label="Correo" type="email" labelPlacement="stacked"
              [value]="borrador.contactoCorreo" (ionInput)="cambiar('contactoCorreo', $event)"></ion-input>
          </ion-item>
          <ion-item>
            <ion-input label="Teléfono" type="tel" labelPlacement="stacked"
              [value]="borrador.contactoTelefono" (ionInput)="cambiar('contactoTelefono', $event)"></ion-input>
          </ion-item>
        </ion-list>

        <ion-button expand="block" class="ion-margin-top" (click)="guardar()">Guardar</ion-button>
        <ion-button expand="block" fill="outline" (click)="editando.set(false)">Cancelar</ion-button>
        <ion-button expand="block" fill="clear" color="medium" (click)="restablecer()">
          Volver a los datos de demostración
        </ion-button>
      }
    </ion-content>
  `
})
export class AcercaPage {
  readonly info = inject(AppInfoService);

  editando = signal(false);
  borrador: AppInfo = { ...this.info.datos() };

  editar(): void {
    this.borrador = { ...this.info.datos() }; // se edita una copia
    this.editando.set(true);
  }

  cambiar(campo: keyof AppInfo, ev: CustomEvent): void {
    this.borrador = { ...this.borrador, [campo]: String(ev.detail.value ?? '') };
  }

  async guardar(): Promise<void> {
    await this.info.actualizar(this.borrador);
    this.editando.set(false);
  }

  async restablecer(): Promise<void> {
    await this.info.restablecer();
    this.editando.set(false);
  }
}
