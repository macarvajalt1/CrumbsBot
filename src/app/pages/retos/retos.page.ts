import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonBadge,
  IonButton,
  IonButtons,
  IonChip,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonProgressBar,
  IonTitle,
  IonToolbar
} from '@ionic/angular';

import {
  ETIQUETA_TIPO,
  MUNDOS,
  type MundoInfo,
  type TipoReto
} from '../../core/models/reto';
import { GamificacionService } from '../../core/services/gamificacion.service';
import { RetosService, type RetoConProgreso } from '../../core/services/retos.service';

type FiltroTipo = 'todos' | TipoReto;

interface GrupoMundo {
  mundo: MundoInfo;
  retos: RetoConProgreso[];
}

@Component({
  selector: 'app-retos',
  standalone: true,
  host: { class: 'ion-page' },
  imports: [
    IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonItem, IonLabel,
    IonNote, IonBadge, IonButton, IonButtons, IonChip, IonProgressBar
  ],
  styles: [`
    .resumen {
      padding: 12px 16px; border-radius: 16px; margin-bottom: 12px;
      background: rgba(var(--ion-color-primary-rgb), 0.12);
    }
    .resumen-fila {
      display: flex; justify-content: space-between; align-items: center;
      margin-bottom: 8px; font-weight: 600;
    }
    .filtros {
      display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px;
    }
    .mundo-titulo {
      display: flex; justify-content: space-between; align-items: center;
      padding: 8px 4px 4px; font-weight: 700; font-size: 1rem;
    }
    .mundo-req { font-size: 0.8rem; opacity: 0.7; font-weight: 400; }
    .meta-badges { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
    .bloqueo { font-size: 0.78rem; opacity: 0.8; margin-top: 2px; }
    .estrellas-nota { text-align: right; font-size: 1rem; }
  `],
  template: `
    <ion-header>
      <ion-toolbar><ion-title>Retos</ion-title>
        <ion-buttons slot="end"><ion-button (click)="irTienda()">🪙 {{ monedas() }} · Tienda</ion-button></ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="resumen">
        <div class="resumen-fila">
          <span>Tus estrellas</span>
          <span>★ {{ totalEstrellas() }} / {{ maxEstrellas }}</span>
        </div>
        <ion-progress-bar [value]="progreso()"></ion-progress-bar>
      </div>

      <div class="resumen">
        <div class="resumen-fila"><span>Logros</span><span>{{ xp() }} XP</span></div>
        <div>{{ medallas().includes('primer-reto') ? '🏅' : '🔒' }} Primer reto completado</div>
        <div>{{ medallas().includes('aprendiz') ? '🏅' : '🔒' }} Aprendiz: junta 200 XP</div>
      </div>

      <div class="filtros">
        @for (f of filtros; track f.id) {
          <ion-chip
            [outline]="filtro() !== f.id"
            [color]="filtro() === f.id ? 'primary' : 'medium'"
            (click)="filtro.set(f.id)"
          >
            {{ f.texto }}
          </ion-chip>
        }
      </div>

      @for (g of grupos(); track g.mundo.pilar) {
        <div class="mundo-titulo">
          <span>{{ g.mundo.icono }} {{ g.mundo.ambiente }} · {{ g.mundo.pilar }}</span>
          @if (g.mundo.estrellasRequeridas > 0) {
            <span class="mundo-req">Requiere {{ g.mundo.estrellasRequeridas }} ☆</span>
          }
        </div>

        <ion-list inset="true">
          @for (r of g.retos; track r.reto.id) {
            <ion-item [button]="r.desbloqueado" [disabled]="!r.desbloqueado" (click)="abrir(r)">
              <ion-label>
                <h2>{{ r.reto.titulo }}</h2>
                <div class="meta-badges">
                  <ion-badge color="primary">{{ etiquetaTipo[r.reto.tipo] }}</ion-badge>
                  @if (r.reto.esJefe) {
                    <ion-badge color="warning">Jefe</ion-badge>
                  }
                </div>
                @if (!r.desbloqueado && r.motivoBloqueo) {
                  <p class="bloqueo">{{ r.motivoBloqueo }}</p>
                }
              </ion-label>
              <ion-note slot="end" class="estrellas-nota">
                @if (r.desbloqueado) {
                  {{ estrellasTexto(r.estrellas) }}
                } @else {
                  🔒
                }
              </ion-note>
            </ion-item>
          }
        </ion-list>
      }
    </ion-content>
  `
})
export class RetosPage {
  private readonly servicio = inject(RetosService);
  private readonly router = inject(Router);

  private readonly juego = inject(GamificacionService);
  readonly monedas = signal(0);
  readonly xp = signal(0);
  readonly medallas = signal<string[]>([]);

  irTienda(): void {
    void this.router.navigate(['/tabs/tienda']);
  }

  readonly etiquetaTipo = ETIQUETA_TIPO;
  readonly maxEstrellas = this.servicio.totalEstrellasMaximas();
  readonly filtros: { id: FiltroTipo; texto: string }[] = [
    { id: 'todos', texto: 'Todos' },
    { id: 'cuadricula', texto: 'Cuadrícula' },
    { id: 'depurar', texto: 'Depurar' },
    { id: 'ordenar', texto: 'Ordenar' },
    { id: 'patron', texto: 'Patrón' }
  ];

  readonly retos = signal<RetoConProgreso[]>([]);
  readonly filtro = signal<FiltroTipo>('todos');

  readonly totalEstrellas = computed(() =>
    this.retos().reduce((suma, r) => suma + r.estrellas, 0)
  );

  readonly progreso = computed(() =>
    this.maxEstrellas === 0 ? 0 : this.totalEstrellas() / this.maxEstrellas
  );

  readonly grupos = computed<GrupoMundo[]>(() => {
    const tipo = this.filtro();
    const filtrados =
      tipo === 'todos' ? this.retos() : this.retos().filter(r => r.reto.tipo === tipo);

    return MUNDOS.map(mundo => ({
      mundo,
      retos: filtrados.filter(r => r.reto.pilar === mundo.pilar)
    })).filter(g => g.retos.length > 0);
  });

  // se ejecuta cada vez que la pantalla aparece, así las estrellas se actualizan al volver de un reto
  async ionViewWillEnter(): Promise<void> {
    // primero se muestra la lista, y cuando SQLite responde se actualizan las estrellas
    this.retos.set(this.servicio.listarSinProgreso());
    this.retos.set(await this.servicio.listar());
    const perfil = await this.juego.cargar();
    this.monedas.set(perfil.monedas);
    this.xp.set(perfil.experiencia);
    this.medallas.set(perfil.medallas);
  }

  estrellasTexto(n: number): string {
    return '★'.repeat(n) + '☆'.repeat(3 - n);
  }

  abrir(r: RetoConProgreso): void {
    if (r.desbloqueado) void this.router.navigate(['/tabs/retos', r.reto.id]);
  }
}
