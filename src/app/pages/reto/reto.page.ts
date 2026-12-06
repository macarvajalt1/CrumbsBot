import { Component, Input, inject, signal, type OnInit } from '@angular/core';
import {
  IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonTitle, IonToolbar
} from '@ionic/angular';

import { TableroCuadriculaComponent } from '../../components/tablero-cuadricula/tablero-cuadricula.component';
import type { Comando, Reto } from '../../core/models/reto';
import { RetosService } from '../../core/services/retos.service';
import { RobotService } from '../../core/services/robot.service';
import { calcularEstrellas, simular, type Estado } from '../../core/utils/simulador';

const ETIQUETA: Record<Comando, string> = {
  avanzar: '⬆ Avanzar',
  izquierda: '↶ Izquierda',
  derecha: '↷ Derecha'
};

const esperar = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

@Component({
  selector: 'app-reto',
  standalone: true,
  host: { class: 'ion-page' },
  imports: [
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton, IonButton,
    TableroCuadriculaComponent
  ],
  styles: [`
    .programa { display: flex; flex-wrap: wrap; gap: 6px; min-height: 44px; margin: 12px 0; }
    .bloque {
      padding: 6px 10px; border-radius: 10px; border: none; cursor: pointer;
      background: rgba(var(--ion-color-primary-rgb), 0.2); color: var(--ion-text-color);
    }
    .bloque.activo { outline: 2px solid var(--ion-color-primary); }
    .paleta { display: flex; gap: 8px; }
    .paleta ion-button { flex: 1; }
    .resultado { text-align: center; font-weight: bold; margin: 12px 0; }
    .contador { text-align: right; opacity: 0.7; margin: 0; }
  `],
  template: `
    @if (reto) {
      <ion-header>
        <ion-toolbar>
          <ion-buttons slot="start"><ion-back-button defaultHref="/tabs/retos"></ion-back-button></ion-buttons>
          <ion-title>{{ reto.titulo }}</ion-title>
        </ion-toolbar>
      </ion-header>

      <ion-content class="ion-padding">
        <p>{{ reto.descripcion }}</p>

        <app-tablero-cuadricula
          [reto]="reto"
          [robot]="robots.actual()"
          [x]="estado().x"
          [y]="estado().y"
          [dir]="estado().dir"
          [choque]="estado().choque"
        ></app-tablero-cuadricula>

        <p class="contador">Bloques: {{ programa().length }} / {{ reto.maxBloques }}</p>
        <div class="programa">
          @for (c of programa(); track $index) {
            <button
              type="button" class="bloque"
              [class.activo]="$index === pasoActual()"
              [disabled]="ejecutando()"
              (click)="quitar($index)"
            >{{ etiqueta[c] }}</button>
          }
        </div>

        <div class="paleta">
          <ion-button [disabled]="ejecutando()" (click)="agregar('avanzar')">{{ etiqueta.avanzar }}</ion-button>
          <ion-button [disabled]="ejecutando()" (click)="agregar('izquierda')">{{ etiqueta.izquierda }}</ion-button>
          <ion-button [disabled]="ejecutando()" (click)="agregar('derecha')">{{ etiqueta.derecha }}</ion-button>
        </div>

        <ion-button expand="block" [disabled]="ejecutando() || programa().length === 0" (click)="ejecutar()">
          ▶ Ejecutar
        </ion-button>
        <ion-button expand="block" fill="outline" [disabled]="ejecutando()" (click)="borrarTodo()">
          Borrar programa
        </ion-button>

        @if (mensaje()) {
          <p class="resultado">{{ mensaje() }}</p>
        }
      </ion-content>
    }
  `
})
export class RetoPage implements OnInit {
  // llega desde la ruta /tabs/retos/:id
  @Input() id = '';

  private readonly retos = inject(RetosService);
  readonly robots = inject(RobotService);

  reto?: Reto;
  etiqueta = ETIQUETA;

  programa = signal<Comando[]>([]);
  estado = signal<Estado>({ x: 0, y: 0, dir: 0, choque: false });
  pasoActual = signal(-1);
  ejecutando = signal(false);
  mensaje = signal('');

  ngOnInit(): void {
    this.reto = this.retos.buscar(this.id);
    if (this.reto) this.reiniciarRobot();
  }

  agregar(c: Comando): void {
    if (this.programa().length >= (this.reto?.maxBloques ?? 0)) return;
    this.programa.update(p => [...p, c]);
    this.mensaje.set('');
  }

  // tocar un bloque lo quita del programa
  quitar(i: number): void {
    this.programa.update(p => p.filter((_, j) => j !== i));
  }

  borrarTodo(): void {
    this.programa.set([]);
    this.mensaje.set('');
    this.reiniciarRobot();
  }

  private reiniciarRobot(): void {
    if (!this.reto) return;
    this.estado.set({ ...this.reto.inicio, choque: false });
    this.pasoActual.set(-1);
  }

  async ejecutar(): Promise<void> {
    if (!this.reto) return;
    this.reiniciarRobot();
    this.mensaje.set('');
    this.ejecutando.set(true);

    // primero se calcula todo, luego se muestra paso a paso
    const { estados, resultado } = simular(this.reto, this.programa());
    for (let i = 1; i < estados.length; i++) {
      await esperar(500);
      this.pasoActual.set(i - 1);
      this.estado.set(estados[i]);
    }
    this.pasoActual.set(-1);

    if (resultado === 'meta') {
      const bloques = this.programa().length;
      const estrellas = calcularEstrellas(bloques, this.reto.optimo);
      const guardado = await this.retos.guardarResultado(this.reto.id, bloques, estrellas);
      this.mensaje.set(
        `¡Lo lograste! ${'★'.repeat(estrellas)}${'☆'.repeat(3 - estrellas)}` +
          (guardado ? '' : ' (no se pudo guardar el progreso)')
      );
    } else if (resultado === 'choque') {
      this.mensaje.set('¡Chocaste! Revisa tu programa e inténtalo otra vez.');
    } else {
      this.mensaje.set('El robot no llegó a la bandera. Revisa los pasos.');
    }
    this.ejecutando.set(false);
  }
}
