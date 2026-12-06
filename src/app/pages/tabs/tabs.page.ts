import { Component, inject, type OnInit } from '@angular/core';
import { IonIcon, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { gameController, home, settings } from 'ionicons/icons';

import { RobotMiniComponent } from '../../components/robot-mini/robot-mini.component';
import { RobotService } from '../../core/services/robot.service';
import { TemaService } from '../../core/services/tema.service';

@Component({
  selector: 'app-tabs',
  standalone: true,
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, RobotMiniComponent],
  templateUrl: './tabs.page.html'
})
export class TabsPage implements OnInit {
  robots = inject(RobotService);
  private tema = inject(TemaService);
  avisoAjustes = false;

  constructor() {
    addIcons({ home, settings, gameController });
  }

  ngOnInit(): void {
    void this.robots.cargar();
    void this.tema.cargar();
  }
}