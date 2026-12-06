import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  Input,
  NgZone,
  type OnDestroy,
  type OnInit
} from '@angular/core';

import { ROBOT_POR_DEFECTO, type RobotConfig } from '../../core/models/robot-config';
import { punto, type Punto } from '../../core/utils/trig';

@Component({
  selector: 'app-robot-avatar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`:host{display:block} svg{width:100%;max-width:280px;margin:0 auto;display:block}`],
  template: `
  <svg viewBox="0 -5 200 255" role="img" aria-label="Robot CrumbsBot">

    <!-- capa (detrás del cuerpo) -->
    @if (config.accesorio === 'capa') {
      <path d="M62 128 L40 218 Q100 240 160 218 L138 128 Z"
            [attr.fill]="config.colorDetalle" opacity="0.85"/>
    }

    <!-- piernas -->
    <rect x="72"  y="200" width="20" height="28" rx="6" [attr.fill]="config.colorDetalle"/>
    <rect x="108" y="200" width="20" height="28" rx="6" [attr.fill]="config.colorDetalle"/>

    <!-- brazos: ángulo base + vaivén con seno -->
    <line x1="62"  y1="140" [attr.x2]="brazoIzq.x" [attr.y2]="brazoIzq.y"
          [attr.stroke]="config.colorDetalle" stroke-width="12" stroke-linecap="round"/>
    <line x1="138" y1="140" [attr.x2]="brazoDer.x" [attr.y2]="brazoDer.y"
          [attr.stroke]="config.colorDetalle" stroke-width="12" stroke-linecap="round"/>

    <!-- cuerpo -->
    <rect x="60" y="120" width="80" height="84" rx="14" [attr.fill]="config.colorCuerpo"/>

    <!-- tornillos del pecho: puntos sobre un círculo (coordenadas polares) que gira -->
    <circle cx="100" cy="165" r="22" fill="none" [attr.stroke]="config.colorDetalle" stroke-width="2"/>
    @for (p of tornillos; track $index) {
      <circle [attr.cx]="p.x" [attr.cy]="p.y" r="3.5" [attr.fill]="config.colorDetalle"/>
    }

    <!-- antena: la punta se calcula con largo y ángulo -->
    <line x1="100" y1="42" [attr.x2]="puntaAntena.x" [attr.y2]="puntaAntena.y"
          stroke="#555" stroke-width="4" stroke-linecap="round"/>
    <circle [attr.cx]="puntaAntena.x" [attr.cy]="puntaAntena.y" r="7" [attr.fill]="config.colorDetalle"/>

    <!-- cabeza -->
    <rect x="50" y="40" width="100" height="70" rx="16" [attr.fill]="config.colorCuerpo"/>

    <!-- ojos -->
    <circle cx="78"  cy="70" [attr.r]="config.tamanoOjos" fill="#fff" stroke="#333" stroke-width="2"/>
    <circle cx="122" cy="70" [attr.r]="config.tamanoOjos" fill="#fff" stroke="#333" stroke-width="2"/>
    <circle [attr.cx]="pupilaIzq.x" [attr.cy]="pupilaIzq.y" [attr.r]="config.tamanoOjos * 0.45" fill="#222"/>
    <circle [attr.cx]="pupilaDer.x" [attr.cy]="pupilaDer.y" [attr.r]="config.tamanoOjos * 0.45" fill="#222"/>

    <!-- boca -->
    <path d="M82 96 Q100 108 118 96" fill="none" stroke="#333" stroke-width="3" stroke-linecap="round"/>

    <!-- lentes -->
    @if (config.accesorio === 'lentes') {
      <g fill="none" stroke="#222" stroke-width="3">
        <circle cx="78"  cy="70" [attr.r]="config.tamanoOjos + 5"/>
        <circle cx="122" cy="70" [attr.r]="config.tamanoOjos + 5"/>
        <line [attr.x1]="78 + config.tamanoOjos + 5" y1="70"
              [attr.x2]="122 - config.tamanoOjos - 5" y2="70"/>
      </g>
    }

    <!-- gorra -->
    @if (config.accesorio === 'gorra') {
      <g [attr.fill]="config.colorDetalle">
        <path d="M52 46 Q100 -8 148 46 Z"/>
        <rect x="100" y="38" width="62" height="9" rx="4"/>
      </g>
    }
  </svg>
  `
})
export class RobotAvatarComponent implements OnInit, OnDestroy {
  @Input() config: RobotConfig = { ...ROBOT_POR_DEFECTO };
  @Input() animado = true;

  t = 0; // tiempo en segundos

  private readonly zone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);
  private frame = 0;

  ngOnInit(): void {
    if (!this.animado) return;
    this.zone.runOutsideAngular(() => {
      const bucle = (ms: number): void => {
        this.t = ms / 1000;
        this.cdr.detectChanges();
        this.frame = requestAnimationFrame(bucle);
      };
      this.frame = requestAnimationFrame(bucle);
    });
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.frame);
  }

  // --- Aquí vive la trigonometría ---
  get puntaAntena(): Punto {
    return punto(100, 42, this.config.largoAntena,
                 this.config.anguloAntena + 8 * Math.sin(this.t * 2));
  }

  get brazoIzq(): Punto {
    return punto(62, 140, 46, 235 + 18 * Math.sin(this.t * 2));
  }

  get brazoDer(): Punto {
    return punto(138, 140, 46, 305 - 18 * Math.sin(this.t * 2));
  }

  get mirada(): number {
    return (this.t * 60) % 360; // las pupilas giran despacito
  }

  get pupilaIzq(): Punto {
    return punto(78, 70, this.config.tamanoOjos * 0.3, this.mirada);
  }

  get pupilaDer(): Punto {
    return punto(122, 70, this.config.tamanoOjos * 0.3, this.mirada);
  }

  get tornillos(): Punto[] {
    return [0, 1, 2, 3, 4, 5].map(k => punto(100, 165, 22, k * 60 + this.t * 40));
  }
}