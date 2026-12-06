import { Component, inject, type OnInit } from '@angular/core';
import { IonIcon, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { home, settings } from 'ionicons/icons';

import { RobotMiniComponent } from '../../components/robot-mini/robot-mini.component';
import { RobotService } from '../../core/services/robot.service';

@Component({
  selector: 'app-tabs',
  standalone: true,
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, RobotMiniComponent],
  templateUrl: './tabs.page.html'
})
export class TabsPage implements OnInit {
  robots = inject(RobotService);
  avisoAjustes = false;

  constructor() {
    addIcons({ home, settings });
  }

  ngOnInit(): void {
    void this.robots.cargar();
  }
}