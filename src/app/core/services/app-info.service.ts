import { Injectable, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

import { APP_INFO_POR_DEFECTO, type AppInfo } from '../models/app-info';

const CLAVE = 'app-info';

@Injectable({ providedIn: 'root' })
export class AppInfoService {
  // lo que muestran las pantallas
  readonly datos = signal<AppInfo>({ ...APP_INFO_POR_DEFECTO });

  // se llama al abrir la app; si no hay nada guardado, deja los datos de demostración
  async iniciar(): Promise<void> {
    const { value } = await Preferences.get({ key: CLAVE });
    if (value) {
      this.datos.set({ ...APP_INFO_POR_DEFECTO, ...JSON.parse(value) });
    } else {
      await this.guardar(APP_INFO_POR_DEFECTO);
    }
  }

  // cambia uno o varios datos; todas las pantallas se actualizan solas
  async actualizar(cambios: Partial<AppInfo>): Promise<void> {
    await this.guardar({ ...this.datos(), ...cambios });
  }

  async restablecer(): Promise<void> {
    await this.guardar(APP_INFO_POR_DEFECTO);
  }

  private async guardar(info: AppInfo): Promise<void> {
    await Preferences.set({ key: CLAVE, value: JSON.stringify(info) });
    this.datos.set(info);
  }
}
