import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import type { RobotConfig } from '../../core/models/robot-config';
import { punto, type Punto } from '../../core/utils/trig';

// solo la cabeza del robot, para la barra de abajo y el login
@Component({
  selector: 'app-robot-mini',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`:host{display:block} svg{width:100%;height:100%;display:block}`],
  template: `
    <svg viewBox="40 -8 120 122">
      <line x1="100" y1="42" [attr.x2]="antena.x" [attr.y2]="antena.y"
            stroke="#555" stroke-width="5" stroke-linecap="round"/>
      <circle [attr.cx]="antena.x" [attr.cy]="antena.y" r="9" [attr.fill]="config.colorDetalle"/>

      <rect x="50" y="40" width="100" height="70" rx="16" [attr.fill]="config.colorCuerpo"/>

      @if (ojosCerrados) {
        <path d="M66 72 Q78 82 90 72" fill="none" stroke="#333" stroke-width="4" stroke-linecap="round"/>
        <path d="M110 72 Q122 82 134 72" fill="none" stroke="#333" stroke-width="4" stroke-linecap="round"/>
      } @else {
        <circle cx="78" cy="70" [attr.r]="config.tamanoOjos" fill="white" stroke="#333" stroke-width="3"/>
        <circle cx="122" cy="70" [attr.r]="config.tamanoOjos" fill="white" stroke="#333" stroke-width="3"/>
        <circle cx="78" cy="70" [attr.r]="config.tamanoOjos * 0.45" fill="#222"/>
        <circle cx="122" cy="70" [attr.r]="config.tamanoOjos * 0.45" fill="#222"/>
      }

      @if (feliz) {
        <path d="M76 91 Q100 112 124 91" fill="none" stroke="#333" stroke-width="4.5" stroke-linecap="round"/>
      } @else {
        <path d="M82 96 Q100 108 118 96" fill="none" stroke="#333" stroke-width="4" stroke-linecap="round"/>
      }
    </svg>
  `
})
export class RobotMiniComponent {
  @Input({ required: true }) config!: RobotConfig;
  @Input() ojosCerrados = false;
  @Input() feliz = false;

  get antena(): Punto {
    return punto(100, 42, this.config.largoAntena, this.config.anguloAntena);
  }
}
