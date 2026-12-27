import { Component, computed, inject, signal } from '@angular/core';
import {
  IonBackButton,
  IonBadge,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonSegment,
  IonSegmentButton,
  IonSpinner,
  IonTitle,
  IonToolbar
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  desktopOutline,
  phonePortraitOutline,
  refreshOutline,
  shieldCheckmarkOutline
} from 'ionicons/icons';

import type { ModoAcceso, SesionDispositivo } from '../../core/models/sesion';
import { AuthService } from '../../core/services/auth.service';
import { SessionService } from '../../core/services/session.service';

@Component({
  selector: 'app-sesiones',
  standalone: true,
  host: { class: 'ion-page' },
  imports: [
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton,
    IonButton, IonIcon, IonList, IonListHeader, IonItem, IonLabel,
    IonBadge, IonSegment, IonSegmentButton, IonSpinner
  ],
  styles: [`
    .card {
      padding: 14px; border-radius: 16px; margin-bottom: 12px;
      background: rgba(var(--ion-color-primary-rgb), .1);
    }
    .card h2 { margin: 0 0 6px; font-size: 1rem; display: flex; align-items: center; gap: 6px; }
    .nota { font-size: .85rem; opacity: .75; margin: 8px 0 0; }
    .aviso { text-align: center; margin: 8px 0; font-size: .9rem; }
    .centro { display: flex; justify-content: center; padding: 24px; }
    .detalle { font-size: .8rem; opacity: .8; }
    .badges { display: flex; gap: 6px; margin-top: 4px; flex-wrap: wrap; }
  `],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/ajustes"></ion-back-button>
        </ion-buttons>
        <ion-title>Sesiones y dispositivos</ion-title>
        <ion-buttons slot="end">
          <ion-button aria-label="Actualizar sesiones" (click)="cargar()">
            <ion-icon slot="icon-only" name="refresh-outline"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="card">
        <h2>
          <ion-icon name="shield-checkmark-outline"></ion-icon>
          Control de accesos
        </h2>
        <ion-segment [value]="modoAcceso()" (ionChange)="cambiarModo($event)">
          <ion-segment-button value="varios">
            <ion-label>Varios</ion-label>
          </ion-segment-button>
          <ion-segment-button value="unico">
            <ion-label>Un solo dispositivo</ion-label>
          </ion-segment-button>
        </ion-segment>
        <p class="nota">
          @if (modoAcceso() === 'unico') {
            Si intentas entrar desde otro equipo teniendo una sesión activa, el ingreso se bloquea.
          } @else {
            Puedes tener la sesión abierta en varios dispositivos a la vez.
          }
        </p>
      </div>

      @if (aviso()) {
        <p class="aviso">{{ aviso() }}</p>
      }

      @if (cargando()) {
        <div class="centro"><ion-spinner name="dots"></ion-spinner></div>
      } @else {
        @if (sesionActual(); as actual) {
          <ion-list inset="true">
            <ion-list-header><ion-label>Este dispositivo</ion-label></ion-list-header>
            <ion-item>
              <ion-icon
                slot="start"
                [name]="actual.plataforma === 'web' ? 'desktop-outline' : 'phone-portrait-outline'"
              ></ion-icon>
              <ion-label>
                <h2>{{ actual.dispositivo }}</h2>
                <p class="detalle">{{ actual.email || auth.usuario()?.email }}</p>
                <p class="detalle">IP: {{ actual.ip }}{{ actual.ciudad ? ' · ' + actual.ciudad : '' }} · Última: {{ formatear(actual.ultimaActividad) }}</p>
                <div class="badges">
                  <ion-badge color="success">Activa</ion-badge>
                  <ion-badge color="primary">Este dispositivo</ion-badge>
                </div>
              </ion-label>
            </ion-item>
          </ion-list>
        }

        @if (otrasActivasCount() > 0) {
          <ion-button expand="block" color="danger" fill="outline" (click)="cerrarOtras()">
            Cerrar todas las demás sesiones ({{ otrasActivasCount() }})
          </ion-button>
        }

        <ion-list inset="true">
          <ion-list-header><ion-label>Otros dispositivos</ion-label></ion-list-header>
          @for (s of otrasSesiones(); track s.id) {
            <ion-item>
              <ion-icon
                slot="start"
                [name]="s.plataforma === 'web' ? 'desktop-outline' : 'phone-portrait-outline'"
              ></ion-icon>
              <ion-label>
                <h2>{{ s.dispositivo }}</h2>
                <p class="detalle">IP: {{ s.ip }}{{ s.ciudad ? ' · ' + s.ciudad : '' }} · {{ formatear(s.ultimaActividad) }}</p>
                <div class="badges">
                  <ion-badge [color]="s.activa ? 'success' : 'medium'">
                    {{ s.activa ? 'Activa' : 'Cerrada' }}
                  </ion-badge>
                </div>
              </ion-label>
              @if (s.activa) {
                <ion-button slot="end" color="danger" fill="clear" (click)="cerrar(s.id)">
                  Cerrar
                </ion-button>
              }
            </ion-item>
          } @empty {
            <ion-item>
              <ion-label>
                <p>No hay otros dispositivos registrados.</p>
              </ion-label>
            </ion-item>
          }
        </ion-list>
      }
    </ion-content>
  `
})
export class SesionesPage {
  private readonly sessionService = inject(SessionService);
  readonly auth = inject(AuthService);

  readonly cargando = signal(true);
  readonly sesiones = signal<SesionDispositivo[]>([]);
  readonly actualId = signal('');
  readonly modoAcceso = signal<ModoAcceso>('varios');
  readonly aviso = signal('');

  readonly sesionActual = computed(() =>
    this.sesiones().find(s => s.id === this.actualId()) ?? null
  );

  readonly otrasSesiones = computed(() =>
    this.sesiones().filter(s => s.id !== this.actualId())
  );

  readonly otrasActivasCount = computed(() =>
    this.otrasSesiones().filter(s => s.activa).length
  );

  constructor() {
    addIcons({
      desktopOutline,
      phonePortraitOutline,
      refreshOutline,
      shieldCheckmarkOutline
    });
  }

  async ionViewWillEnter(): Promise<void> {
    await this.cargar();
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.aviso.set('');
    try {
      const [id, modo, inicial] = await Promise.all([
        this.sessionService.obtenerSesionActualId(),
        this.sessionService.obtenerModoAcceso(),
        this.sessionService.listarSesiones()
      ]);
      let lista = inicial;
      const usuario = this.auth.usuario();
      if (usuario && !lista.some(s => s.id === id)) {
        await this.sessionService.registrarIngreso(usuario.uid, usuario.email);
        lista = await this.sessionService.listarSesiones();
      }
      this.actualId.set(id);
      this.modoAcceso.set(modo);
      this.sesiones.set(lista);
    } catch {
      this.aviso.set('No se pudieron cargar las sesiones. Revisa tu conexión.');
    } finally {
      this.cargando.set(false);
    }
  }

  async cambiarModo(ev: CustomEvent): Promise<void> {
    const modo = ev.detail.value as ModoAcceso;
    if (modo === this.modoAcceso()) return;
    this.modoAcceso.set(modo);
    try {
      await this.sessionService.cambiarModoAcceso(modo);
      this.aviso.set(
        modo === 'unico'
          ? 'Modo de un solo dispositivo activado.'
          : 'Modo de varios dispositivos activado.'
      );
    } catch {
      this.aviso.set('No se pudo guardar el modo de acceso.');
    }
  }

  async cerrar(sessionId: string): Promise<void> {
    try {
      await this.sessionService.cerrarSesionRemota(sessionId);
      this.aviso.set('Sesión cerrada correctamente.');
      await this.cargar();
    } catch {
      this.aviso.set('No se pudo cerrar esa sesión.');
    }
  }

  async cerrarOtras(): Promise<void> {
    try {
      const cantidad = await this.sessionService.cerrarOtrasSesiones();
      this.aviso.set(
        cantidad === 1
          ? 'Se cerró 1 sesión en otro dispositivo.'
          : `Se cerraron ${cantidad} sesiones en otros dispositivos.`
      );
      await this.cargar();
    } catch {
      this.aviso.set('No se pudieron cerrar las otras sesiones.');
    }
  }

  formatear(ms: number): string {
    return new Date(ms).toLocaleString('es-EC', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}
