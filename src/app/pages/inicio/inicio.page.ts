import { Component, inject, signal } from '@angular/core';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonTitle,
  IonToolbar
} from '@ionic/angular';

import { AppInfoService } from '../../core/services/app-info.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-inicio',
  standalone: true,
  host: { class: 'ion-page' },
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonItem, IonInput, IonButton],
  styles: [`
    .logo { width: 72px; height: 72px; object-fit: contain; display: block; margin: 8px auto; }
    .tarjeta-nombre {
      margin: 16px 0; padding: 14px; border-radius: 16px;
      background: rgba(var(--ion-color-primary-rgb), 0.12);
    }
    .aviso { text-align: center; margin: 8px 0 0; font-size: 0.9rem; }
  `],
  template: `
    <ion-header>
      <ion-toolbar><ion-title>{{ info.datos().nombre }}</ion-title></ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <img class="logo" [src]="info.datos().logo" alt="Logo" />
      <h2>Hola, {{ auth.usuario()?.nombre || auth.usuario()?.email }}</h2>
      <p>Aquí va tu progreso y tu robot.</p>

      @if (!auth.usuario()?.nombre) {
        <div class="tarjeta-nombre">
          <h3>¡Agrega tu nombre!</h3>
          <p>Así CrumbsBot puede saludarte por tu nombre.</p>
          <ion-item lines="none">
            <ion-input
              label="Tu nombre"
              labelPlacement="stacked"
              type="text"
              autocomplete="name"
              placeholder="Ej. Michelle"
              [value]="nombre()"
              (ionInput)="cambiarNombre($event)"
            ></ion-input>
          </ion-item>
          <ion-button
            expand="block"
            class="ion-margin-top"
            [disabled]="guardando()"
            (click)="guardarNombre()"
          >
            Guardar nombre
          </ion-button>
          @if (aviso()) {
            <p class="aviso">{{ aviso() }}</p>
          }
        </div>
      }
    </ion-content>
  `
})
export class InicioPage {
  auth = inject(AuthService);
  info = inject(AppInfoService);

  nombre = signal('');
  guardando = signal(false);
  aviso = signal('');

  cambiarNombre(ev: CustomEvent): void {
    this.nombre.set(String(ev.detail.value ?? ''));
    this.aviso.set('');
  }

  async guardarNombre(): Promise<void> {
    const limpio = this.nombre().trim();
    if (limpio.length < 2) {
      this.aviso.set('Escribe al menos 2 letras.');
      return;
    }
    this.guardando.set(true);
    try {
      await this.auth.actualizarNombre(limpio);
    } catch {
      this.aviso.set('No se pudo guardar tu nombre. Revisa tu conexión.');
    } finally {
      this.guardando.set(false);
    }
  }
}
