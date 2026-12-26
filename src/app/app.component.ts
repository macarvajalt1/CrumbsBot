import { Component, inject, type OnInit } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';

import { ActualizacionService } from './core/services/actualizacion.service';
import { AppInfoService } from './core/services/app-info.service';
import { TemaService } from './core/services/tema.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent implements OnInit {
  private tema = inject(TemaService);
  private info = inject(AppInfoService);
  private actualizacion = inject(ActualizacionService);

  ngOnInit(): void {
    // aplica el tema guardado en el dispositivo antes de mostrar nada más
    void this.tema.iniciar();
    void this.info.iniciar();
    void this.actualizacion.revisar();
  }
}
