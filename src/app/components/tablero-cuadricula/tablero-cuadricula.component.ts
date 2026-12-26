import { Component, Input } from '@angular/core';

import type { RetoTablero } from '../../core/models/reto';
import type { RobotConfig } from '../../core/models/robot-config';
import { RobotMiniComponent } from '../robot-mini/robot-mini.component';

// dibuja la cuadrícula; no calcula nada, solo muestra lo que le pasan
@Component({
  selector: 'app-tablero-cuadricula',
  standalone: true,
  imports: [RobotMiniComponent],
  styles: [`
    .tablero {
      position: relative; display: grid; width: 100%; max-width: 360px; margin: 0 auto;
      border-radius: 16px; overflow: hidden;
    }
    .celda {
      display: flex; align-items: center; justify-content: center; font-size: 1.5rem;
      background: rgba(var(--ion-color-primary-rgb), 0.08);
    }
    .celda.par { background: rgba(var(--ion-color-primary-rgb), 0.18); }
    .robot {
      position: absolute; padding: 6%; box-sizing: border-box;
      transition: left 0.35s ease, top 0.35s ease;
    }
    .robot.choque { animation: temblor 0.3s; }
    .robot app-robot-mini { width: 100%; height: 100%; }
    .flecha { position: absolute; inset: 0; transition: transform 0.35s ease; }
    .flecha::after {
      content: ''; position: absolute; right: 0; top: 50%; transform: translateY(-50%);
      border-left: 10px solid var(--ion-color-primary);
      border-top: 7px solid transparent; border-bottom: 7px solid transparent;
    }
    @keyframes temblor {
      25% { margin-left: -4px; } 75% { margin-left: 4px; }
    }
  `],
  template: `
    <div
      class="tablero"
      [style.aspect-ratio]="reto.columnas + ' / ' + reto.filas"
      [style.grid-template-columns]="'repeat(' + reto.columnas + ', 1fr)'"
      [style.grid-template-rows]="'repeat(' + reto.filas + ', 1fr)'"
    >
      @for (c of celdas; track c.i) {
        <div class="celda" [class.par]="c.par">{{ c.icono }}</div>
      }

      <div
        class="robot"
        [class.choque]="choque"
        [style.left.%]="(x * 100) / reto.columnas"
        [style.top.%]="(y * 100) / reto.filas"
        [style.width.%]="100 / reto.columnas"
        [style.height.%]="100 / reto.filas"
      >
        <app-robot-mini [config]="robot"></app-robot-mini>
        <!-- 0° apunta a la derecha; el eje Y de la pantalla va al revés, por eso el signo menos -->
        <div class="flecha" [style.transform]="'rotate(' + -dir + 'deg)'"></div>
      </div>
    </div>
  `
})
export class TableroCuadriculaComponent {
  @Input({ required: true }) reto!: RetoTablero;
  @Input({ required: true }) robot!: RobotConfig;
  @Input() x = 0;
  @Input() y = 0;
  @Input() dir = 0;
  @Input() choque = false;

  get celdas(): { i: number; par: boolean; icono: string }[] {
    const lista = [];
    for (let fila = 0; fila < this.reto.filas; fila++) {
      for (let col = 0; col < this.reto.columnas; col++) {
        const esMeta = col === this.reto.meta.x && fila === this.reto.meta.y;
        const esRoca = this.reto.obstaculos.some(o => o.x === col && o.y === fila);
        lista.push({
          i: fila * this.reto.columnas + col,
          par: (fila + col) % 2 === 0,
          icono: esMeta ? '🏁' : esRoca ? '🌲' : ''
        });
      }
    }
    return lista;
  }
}
