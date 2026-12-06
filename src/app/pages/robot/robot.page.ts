import { ChangeDetectorRef, Component, inject, type OnInit } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonButton, IonButtons, IonContent, IonHeader, IonItem, IonLabel, IonRange,
  IonSelect, IonSelectOption, IonText, IonTitle, IonToolbar
} from '@ionic/angular';

import { RobotAvatarComponent } from '../../components/robot-avatar/robot-avatar.component';
import { ROBOT_POR_DEFECTO, type RobotConfig } from '../../core/models/robot-config';
import { AuthService } from '../../core/services/auth.service';
import { RobotService } from '../../core/services/robot.service';

@Component({
  selector: 'app-robot',
  standalone: true,
  imports: [
    IonHeader, IonToolbar, IonTitle, IonButtons, IonContent, IonItem, IonLabel, IonRange,
    IonSelect, IonSelectOption, IonButton, IonText, RobotAvatarComponent
  ],
  templateUrl: './robot.page.html'
})
export class RobotPage implements OnInit {
  private readonly robots = inject(RobotService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);

  config: RobotConfig = { ...ROBOT_POR_DEFECTO };
  aviso = '';
  avisoError = false;

  async ngOnInit(): Promise<void> {
    this.config = await this.robots.cargar();
    this.cdr.markForCheck();
  }

  // objeto nuevo para que el robot (OnPush) se redibuje
  cambiar(parcial: Partial<RobotConfig>): void {
    this.config = { ...this.config, ...parcial };
  }

  async guardar(): Promise<void> {
    const enNube = await this.robots.guardar(this.config);
    this.avisoError = !enNube;
    this.aviso = enNube
      ? 'Robot guardado en la nube'
      : 'Guardado solo en este dispositivo, sin conexión';
    this.cdr.markForCheck();
  }

  async cerrarSesion(): Promise<void> {
    await this.auth.cerrarSesion();
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}