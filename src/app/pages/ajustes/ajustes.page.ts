import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonRange,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar
} from '@ionic/angular';

import {
  COLORES,
  FUENTES,
  TAMANO_MAX,
  TAMANO_MIN,
  type FuenteTema,
  type ModoTema
} from '../../core/models/tema-config';
import { AuthService } from '../../core/services/auth.service';
import { TemaService } from '../../core/services/tema.service';

@Component({
  selector: 'app-ajustes',
  standalone: true,
  host: { class: 'ion-page' },
  imports: [
    IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonInput, IonList, IonListHeader,
    IonItem, IonLabel, IonSegment, IonSegmentButton, IonSelect, IonSelectOption, IonRange
  ],
  styles: [`
    .colores { display: flex; flex-wrap: wrap; gap: 12px; padding: 12px 16px; }
    .color {
      width: 44px; height: 44px; border-radius: 50%;
      border: 3px solid transparent; cursor: pointer;
    }
    .color.activo { border-color: var(--ion-text-color); }
    .vista-previa { margin: 12px 16px; padding: 16px; border-radius: 16px;
      background: rgba(var(--ion-color-primary-rgb), 0.15); }
    .aviso { text-align: center; margin: 8px 0; }
  `],
  template: `
    <ion-header>
      <ion-toolbar><ion-title>Ajustes</ion-title></ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-list>
        <ion-list-header><ion-label>Tu perfil</ion-label></ion-list-header>
        <ion-item>
          <ion-input
            label="Tu nombre"
            labelPlacement="stacked"
            type="text"
            autocomplete="name"
            placeholder="Ej. Michelle"
            [value]="nombreInput()"
            (ionInput)="cambiarNombre($event)"
          ></ion-input>
        </ion-item>
        <ion-button
          expand="block"
          fill="outline"
          class="ion-margin-horizontal ion-margin-top"
          [disabled]="guardandoNombre()"
          (click)="guardarNombre()"
        >
          Guardar nombre
        </ion-button>
        @if (avisoNombre()) {
          <p class="aviso">{{ avisoNombre() }}</p>
        }

        <ion-list-header><ion-label>Color principal</ion-label></ion-list-header>
        <div class="colores">
          @for (c of colores; track c.hex) {
            <button
              type="button"
              class="color"
              [class.activo]="tema.actual().colorPrincipal === c.hex"
              [style.background]="c.hex"
              [attr.aria-label]="c.nombre"
              (click)="tema.cambiar({ colorPrincipal: c.hex })"
            ></button>
          }
        </div>

        <ion-list-header><ion-label>Modo</ion-label></ion-list-header>
        <ion-segment [value]="tema.actual().modo" (ionChange)="cambiarModo($event)">
          <ion-segment-button value="sistema"><ion-label>Sistema</ion-label></ion-segment-button>
          <ion-segment-button value="claro"><ion-label>Claro</ion-label></ion-segment-button>
          <ion-segment-button value="oscuro"><ion-label>Oscuro</ion-label></ion-segment-button>
        </ion-segment>

        <ion-list-header><ion-label>Letra</ion-label></ion-list-header>
        <ion-item>
          <ion-select
            label="Fuente"
            interface="popover"
            [value]="tema.actual().fuente"
            (ionChange)="cambiarFuente($event)"
          >
            @for (f of fuentes; track f.id) {
              <ion-select-option [value]="f.id">{{ f.nombre }}</ion-select-option>
            }
          </ion-select>
        </ion-item>

        <ion-item>
          <ion-range
            label="Tamaño"
            labelPlacement="start"
            [min]="min"
            [max]="max"
            [step]="1"
            [pin]="true"
            [value]="tema.actual().tamano"
            (ionInput)="cambiarTamano($event)"
          ></ion-range>
        </ion-item>
      </ion-list>

      <div class="vista-previa">
        <h2>Así se verá tu app</h2>
        <p>El robot te ayuda a pensar paso a paso para resolver cada reto.</p>
      </div>

      <ion-button expand="block" (click)="guardar()">Guardar cambios</ion-button>
      <ion-button expand="block" fill="outline" (click)="tema.restablecer()">Restablecer</ion-button>
      @if (mensaje()) {
        <p class="aviso">{{ mensaje() }}</p>
      }

      <ion-button expand="block" fill="outline" class="ion-margin-top" (click)="sesiones()">
        Sesiones y dispositivos
      </ion-button>

      <ion-button expand="block" fill="outline" (click)="acerca()">
        Acerca de la app
      </ion-button>

      <ion-button expand="block" fill="outline"
        href="https://crumbsbot-paginaof.vercel.app/" target="_blank">
        Página oficial
      </ion-button>

      <ion-button expand="block" fill="clear" href="mailto:crumbsbot.avisos@gmail.com">
        crumbsbot.avisos@gmail.com
      </ion-button>

      <ion-button expand="block" color="danger" (click)="salir()">
        Cerrar sesión
      </ion-button>
    </ion-content>
  `
})
export class AjustesPage {
  private auth = inject(AuthService);
  private router = inject(Router);
  tema = inject(TemaService);

  colores = COLORES;
  fuentes = (Object.keys(FUENTES) as FuenteTema[]).map(id => ({ id, nombre: FUENTES[id].nombre }));
  min = TAMANO_MIN;
  max = TAMANO_MAX;
  mensaje = signal('');
  nombreInput = signal('');
  guardandoNombre = signal(false);
  avisoNombre = signal('');

  ionViewWillEnter(): void {
    this.nombreInput.set(this.auth.usuario()?.nombre ?? '');
    this.avisoNombre.set('');
  }

  cambiarNombre(ev: CustomEvent): void {
    this.nombreInput.set(String(ev.detail.value ?? ''));
    this.avisoNombre.set('');
  }

  async guardarNombre(): Promise<void> {
    const limpio = this.nombreInput().trim();
    if (limpio.length < 2) {
      this.avisoNombre.set('Escribe al menos 2 letras.');
      return;
    }
    this.guardandoNombre.set(true);
    try {
      const enNube = await this.auth.actualizarNombre(limpio);
      this.avisoNombre.set(
        enNube ? 'Nombre guardado.' : 'Nombre actualizado en tu sesión (sin respaldo en nube).'
      );
    } catch {
      this.avisoNombre.set('No se pudo actualizar tu nombre. Revisa tu conexión.');
    } finally {
      this.guardandoNombre.set(false);
    }
  }

  cambiarModo(ev: CustomEvent): void {
    this.tema.cambiar({ modo: ev.detail.value as ModoTema });
  }

  cambiarFuente(ev: CustomEvent): void {
    this.tema.cambiar({ fuente: ev.detail.value as FuenteTema });
  }

  cambiarTamano(ev: CustomEvent): void {
    this.tema.cambiar({ tamano: ev.detail.value as number });
  }

  async guardar(): Promise<void> {
    const enNube = await this.tema.guardar();
    this.mensaje.set(
      enNube ? 'Guardado en tu cuenta.' : 'Guardado en este dispositivo. Se subirá cuando haya conexión.'
    );
  }

  sesiones(): void {
    void this.router.navigateByUrl('/tabs/sesiones');
  }

  acerca(): void {
    void this.router.navigateByUrl('/tabs/acerca');
  }

  async salir(): Promise<void> {
    await this.auth.cerrarSesion();
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}
