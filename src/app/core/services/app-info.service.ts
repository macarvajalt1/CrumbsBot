import { Injectable, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

import { APP_INFO_POR_DEFECTO, type AppInfo } from '../models/app-info';

const CLAVE = 'app-info';

@Injectable({ providedIn: 'root' })
export class AppInfoService {
  // lo que muestran las pantallas
  readonly datos = signal<AppInfo>({ ...APP_INFO_POR_DEFECTO });

  // se llama al abrir la app; guarda los datos en el dispositivo para usarlos sin conexión
  async iniciar(): Promise<void> {
    await this.guardar(APP_INFO_POR_DEFECTO);
  }

  private async guardar(info: AppInfo): Promise<void> {
    await Preferences.set({ key: CLAVE, value: JSON.stringify(info) });
    this.datos.set(info);
  }
}
