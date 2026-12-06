import { Injectable, inject, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { doc, getDoc, setDoc } from 'firebase/firestore';

import { db } from '../firebase';
import { FUENTES, TEMA_POR_DEFECTO, type TemaConfig } from '../models/tema-config';
import { variablesDeColor } from '../utils/color';
import { conTiempo } from '../utils/con-tiempo';

import { AuthService } from './auth.service';

const CLAVE = 'tema-config';

@Injectable({ providedIn: 'root' })
export class TemaService {
  private readonly auth = inject(AuthService);
  private readonly oscuroSistema = window.matchMedia('(prefers-color-scheme: dark)');

  // el tema que se está viendo ahora
  readonly actual = signal<TemaConfig>({ ...TEMA_POR_DEFECTO });

  constructor() {
    // si el modo es "sistema" y el teléfono cambia de claro a oscuro, la app lo sigue
    this.oscuroSistema.addEventListener('change', () => {
      if (this.actual().modo === 'sistema') this.aplicar(this.actual());
    });
  }

  // usuarios/{uid}/datos/tema
  private docTema(uid: string) {
    return doc(db, 'usuarios', uid, 'datos', 'tema');
  }

  // se llama al abrir la app: usa lo guardado en el dispositivo, sin esperar a la nube
  async iniciar(): Promise<void> {
    const local = await this.leerLocal();
    this.poner(local ?? { ...TEMA_POR_DEFECTO });
  }

  // se llama después de entrar: revisa si en la nube hay una copia más reciente
  async cargar(): Promise<void> {
    const local = await this.leerLocal();
    const uid = this.auth.usuario()?.uid;
    if (!uid) return;

    try {
      const snap = await conTiempo(getDoc(this.docTema(uid)));
      const nube = snap.exists() ? (snap.data() as TemaConfig) : null;
      const fechaNube = nube?.modificado ?? 0;
      const fechaLocal = local?.modificado ?? 0;

      // gana la copia más reciente
      if (nube && fechaNube > fechaLocal) {
        const tema = { ...TEMA_POR_DEFECTO, ...nube };
        await this.guardarLocal(tema);
        this.poner(tema);
      } else if (local && fechaLocal > fechaNube) {
        await conTiempo(setDoc(this.docTema(uid), local));
      }
    } catch {
      // sin internet, se queda con lo del dispositivo
    }
  }

  // cambia uno o varios valores y se ve al instante, pero todavía no se guarda
  cambiar(cambios: Partial<TemaConfig>): void {
    this.poner({ ...this.actual(), ...cambios });
  }

  restablecer(): void {
    this.poner({ ...TEMA_POR_DEFECTO });
  }

  // guarda en el dispositivo y en la nube; devuelve true si se pudo subir
  async guardar(): Promise<boolean> {
    const tema: TemaConfig = { ...this.actual(), modificado: Date.now() };
    await this.guardarLocal(tema);
    this.actual.set(tema);

    const uid = this.auth.usuario()?.uid;
    if (!uid) return false;

    try {
      await conTiempo(setDoc(this.docTema(uid), tema));
      return true;
    } catch (error) {
      console.error('No se pudo guardar el tema en Firestore:', error);
      return false;
    }
  }

  private poner(tema: TemaConfig): void {
    this.actual.set(tema);
    this.aplicar(tema);
  }

  // aquí el tema se convierte en variables CSS sobre <html>
  private aplicar(tema: TemaConfig): void {
    const raiz = document.documentElement;

    for (const [nombre, valor] of Object.entries(variablesDeColor(tema.colorPrincipal))) {
      raiz.style.setProperty(nombre, valor);
    }

    raiz.style.setProperty('--ion-font-family', FUENTES[tema.fuente].css);
    raiz.style.fontSize = `${tema.tamano}px`;

    const oscuro = tema.modo === 'oscuro' || (tema.modo === 'sistema' && this.oscuroSistema.matches);
    raiz.classList.toggle('ion-palette-dark', oscuro);
  }

  private async leerLocal(): Promise<TemaConfig | null> {
    const { value } = await Preferences.get({ key: CLAVE });
    return value ? { ...TEMA_POR_DEFECTO, ...JSON.parse(value) } : null;
  }

  private async guardarLocal(tema: TemaConfig): Promise<void> {
    await Preferences.set({ key: CLAVE, value: JSON.stringify(tema) });
  }
}
