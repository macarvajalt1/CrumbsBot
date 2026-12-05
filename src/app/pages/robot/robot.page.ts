import { Component, inject, type OnInit } from '@angular/core';
import {
  IonButton, IonContent, IonHeader, IonItem, IonLabel, IonRange,
  IonSelect, IonSelectOption, IonTitle, IonToolbar
} from '@ionic/angular';

import { RobotAvatarComponent } from '../../components/robot-avatar/robot-avatar.component';
import { ROBOT_POR_DEFECTO, type RobotConfig } from '../../core/models/robot-config';
import { RobotService } from '../../core/services/robot.service';

@Component({
  selector: 'app-robot',
  standalone: true,
  imports: [
    IonHeader, IonToolbar, IonTitle, IonContent, IonItem, IonLabel, IonRange,
    IonSelect, IonSelectOption, IonButton, RobotAvatarComponent
  ],
  templateUrl: './robot.page.html'
})
export class RobotPage implements OnInit {
  private readonly robots = inject(RobotService);

  config: RobotConfig = { ...ROBOT_POR_DEFECTO };

  async ngOnInit(): Promise<void> {
    this.config = await this.robots.cargar();
  }

  // Se crea un objeto nuevo para que el robot (OnPush) se redibuje
  cambiar(parcial: Partial<RobotConfig>): void {
    this.config = { ...this.config, ...parcial };
  }

  guardar(): Promise<void> {
    return this.robots.guardar(this.config);
  }
}