import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { RobotConfig, ROBOT_POR_DEFECTO } from '../models/robot-config';

const CLAVE = 'robot-config';

@Injectable({ providedIn: 'root' })
export class RobotService {
  async cargar(): Promise<RobotConfig> {
    const { value } = await Preferences.get({ key: CLAVE });
    return value ? { ...ROBOT_POR_DEFECTO, ...JSON.parse(value) } : { ...ROBOT_POR_DEFECTO };
  }

  async guardar(config: RobotConfig) {
    await Preferences.set({
      key: CLAVE,
      value: JSON.stringify({ ...config, modificado: Date.now() })
    });
    // Más adelante: subir también a Firestore (usuarios/{uid}/robot)
  }
}