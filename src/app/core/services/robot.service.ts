import { Injectable, inject, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { doc, getDoc, setDoc } from 'firebase/firestore';

import { db } from '../firebase';
import { ROBOT_POR_DEFECTO, type RobotConfig } from '../models/robot-config';

import { AuthService } from './auth.service';

const CLAVE = 'robot-config';

// si Firebase no responde en 5 segundos, se corta
function conTiempo<T>(promesa: Promise<T>, ms = 5000): Promise<T> {
  return Promise.race([
    promesa,
    new Promise<never>((_, rechazar) => setTimeout(() => rechazar(new Error('tiempo')), ms))
  ]);
}

@Injectable({ providedIn: 'root' })
export class RobotService {
  private readonly auth = inject(AuthService);

  // el robot que se muestra en la barra de abajo
  readonly actual = signal<RobotConfig>({ ...ROBOT_POR_DEFECTO });

  // usuarios/{uid}/datos/robot
  private docRobot(uid: string) {
    return doc(db, 'usuarios', uid, 'datos', 'robot');
  }

  async cargar(): Promise<RobotConfig> {
    const robot = await this.buscar();
    this.actual.set(robot);
    return robot;
  }

  private async buscar(): Promise<RobotConfig> {
    const local = await this.leerLocal();
    const uid = this.auth.usuario()?.uid;
    if (!uid) return local ?? { ...ROBOT_POR_DEFECTO };

    try {
      const snap = await conTiempo(getDoc(this.docRobot(uid)));
      const nube = snap.exists() ? (snap.data() as RobotConfig) : null;
      const fechaNube = nube?.modificado ?? 0;
      const fechaLocal = local?.modificado ?? 0;

      // gana la copia más reciente
      if (nube && fechaNube > fechaLocal) {
        await this.guardarLocal(nube);
        return { ...ROBOT_POR_DEFECTO, ...nube };
      }
      if (local && fechaLocal > fechaNube) {
        await conTiempo(setDoc(this.docRobot(uid), local));
      }
    } catch {
      // sin internet, se usa lo del dispositivo
    }
    return local ?? { ...ROBOT_POR_DEFECTO };
  }

  // devuelve true si se pudo subir a la nube
  async guardar(config: RobotConfig): Promise<boolean> {
    const robot: RobotConfig = { ...config, modificado: Date.now() };
    await this.guardarLocal(robot);
    this.actual.set(robot);

    const uid = this.auth.usuario()?.uid;
    if (!uid) return false;

    try {
      await conTiempo(setDoc(this.docRobot(uid), robot));
      return true;
    } catch (error) {
      console.error('No se pudo guardar en Firestore:', error);
      return false;
    }
  }

  private async leerLocal(): Promise<RobotConfig | null> {
    const { value } = await Preferences.get({ key: CLAVE });
    return value ? { ...ROBOT_POR_DEFECTO, ...JSON.parse(value) } : null;
  }

  private async guardarLocal(config: RobotConfig): Promise<void> {
    await Preferences.set({ key: CLAVE, value: JSON.stringify(config) });
  }
}