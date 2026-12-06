import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  Input,
  NgZone,
  type OnDestroy,
  type OnInit,
} from '@angular/core';

import { ROBOT_POR_DEFECTO, type RobotConfig } from '../../core/models/robot-config';
import { punto, type Punto } from '../../core/utils/trig';

@Component({
  selector: 'app-robot-avatar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      :host {
        display: block;
      }
      svg {
        width: 100%;
        max-width: 280px;
        margin: 0 auto;
        display: block;
      }
    `,
  ],
  template: `
    <svg viewBox="0 -5 200 255">
      @if (config.accesorio === 'capa') {
        <path d="M62 128 L40 218 Q100 240 160 218 L138 128 Z" [attr.fill]="config.colorDetalle" opacity="0.85" />
      }

      <!-- piernas -->
      <rect x="72" y="200" width="20" height="28" rx="6" [attr.fill]="config.colorDetalle" />
      <rect x="108" y="200" width="20" height="28" rx="6" [attr.fill]="config.colorDetalle" />

      <!-- brazos -->
      <line
        x1="62"
        y1="140"
        [attr.x2]="brazoIzq.x"
        [attr.y2]="brazoIzq.y"
        [attr.stroke]="config.colorDetalle"
        stroke-width="12"
        stroke-linecap="round"
      />
      <line
        x1="138"
        y1="140"
        [attr.x2]="brazoDer.x"
        [attr.y2]="brazoDer.y"
        [attr.stroke]="config.colorDetalle"
        stroke-width="12"
        stroke-linecap="round"
      />

      <!-- cuerpo -->
      <rect x="60" y="120" width="80" height="84" rx="14" [attr.fill]="config.colorCuerpo" />

      <!-- tornillos del pecho -->
      <circle cx="100" cy="165" r="22" fill="none" [attr.stroke]="config.colorDetalle" stroke-width="2" />
      @for (t of tornillos; track $index) {
        <circle [attr.cx]="t.x" [attr.cy]="t.y" r="3.5" [attr.fill]="config.colorDetalle" />
      }

      <!-- antena -->
      <line
        x1="100"
        y1="42"
        [attr.x2]="antena.x"
        [attr.y2]="antena.y"
        stroke="#555"
        stroke-width="4"
        stroke-linecap="round"
      />
      <circle [attr.cx]="antena.x" [attr.cy]="antena.y" r="7" [attr.fill]="config.colorDetalle" />

      <!-- cabeza -->
      <rect x="50" y="40" width="100" height="70" rx="16" [attr.fill]="config.colorCuerpo" />

      <!-- ojos -->
      <circle cx="78" cy="70" [attr.r]="config.tamanoOjos" fill="white" stroke="#333" stroke-width="2" />
      <circle cx="122" cy="70" [attr.r]="config.tamanoOjos" fill="white" stroke="#333" stroke-width="2" />
      <circle [attr.cx]="pupilaIzq.x" [attr.cy]="pupilaIzq.y" [attr.r]="config.tamanoOjos * 0.45" fill="#222" />
      <circle [attr.cx]="pupilaDer.x" [attr.cy]="pupilaDer.y" [attr.r]="config.tamanoOjos * 0.45" fill="#222" />

      <!-- boca -->
      <path d="M82 96 Q100 108 118 96" fill="none" stroke="#333" stroke-width="3" stroke-linecap="round" />

      @if (config.accesorio === 'lentes') {
        <g fill="none" stroke="#222" stroke-width="3">
          <circle cx="78" cy="70" [attr.r]="config.tamanoOjos + 5" />
          <circle cx="122" cy="70" [attr.r]="config.tamanoOjos + 5" />
          <line [attr.x1]="78 + config.tamanoOjos + 5" y1="70" [attr.x2]="122 - config.tamanoOjos - 5" y2="70" />
        </g>
      }

      @if (config.accesorio === 'gorra') {
        <g [attr.fill]="config.colorDetalle">
          <path d="M52 46 Q100 -8 148 46 Z" />
          <rect x="100" y="38" width="62" height="9" rx="4" />
        </g>
      }
    </svg>
  `,
})
export class RobotAvatarComponent implements OnInit, OnDestroy {
  @Input() config: RobotConfig = { ...ROBOT_POR_DEFECTO };
  @Input() animado = true;

  // segundos que lleva corriendo la animación
  tiempo = 0;

  private zone = inject(NgZone);
  private cdr = inject(ChangeDetectorRef);
  private idAnimacion = 0;

  ngOnInit(): void {
    if (!this.animado) return;

    // la animación corre fuera de Angular para no recargar toda la app
    this.zone.runOutsideAngular(() => {
      const actualizar = (ms: number): void => {
        this.tiempo = ms / 1000;
        this.cdr.detectChanges();
        this.idAnimacion = requestAnimationFrame(actualizar);
      };
      this.idAnimacion = requestAnimationFrame(actualizar);
    });
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.idAnimacion);
  }

  // balanceo: va y viene entre -1 y 1
  private get vaiven(): number {
    return Math.sin(this.tiempo * 2);
  }

  // punto(x, y, largo, grados) calcula la punta de cada pieza
  get antena(): Punto {
    return punto(100, 42, this.config.largoAntena, this.config.anguloAntena + 8 * this.vaiven);
  }

  get brazoIzq(): Punto {
    return punto(62, 140, 46, 235 + 18 * this.vaiven);
  }

  get brazoDer(): Punto {
    return punto(138, 140, 46, 305 - 18 * this.vaiven);
  }

  // las pupilas giran en círculo
  private get giroPupila(): number {
    return (this.tiempo * 60) % 360;
  }

  get pupilaIzq(): Punto {
    return punto(78, 70, this.config.tamanoOjos * 0.3, this.giroPupila);
  }

  get pupilaDer(): Punto {
    return punto(122, 70, this.config.tamanoOjos * 0.3, this.giroPupila);
  }

  // 6 tornillos repartidos cada 60 grados, que van girando
  get tornillos(): Punto[] {
    const puntos: Punto[] = [];
    for (let i = 0; i < 6; i++) {
      puntos.push(punto(100, 165, 22, i * 60 + this.tiempo * 40));
    }
    return puntos;
  }
}
