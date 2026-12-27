import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { collection, doc, getDoc, getDocs, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';

import { environment } from '../../../environments/environment';
import { auth, db } from '../firebase';
import type {
  ConfigSeguridad,
  ModoAcceso,
  ResultadoRegistroSesion,
  SesionDispositivo
} from '../models/sesion';
import { conTiempo } from '../utils/con-tiempo';

const CLAVE_SESION_ID = 'sesion-dispositivo-id';
// el APK no tiene servidor propio: llama a la función publicada en Vercel
const URL_WEB = 'https://crumbs-bot.vercel.app';

function generarId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `s-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function detectarDispositivo(): { dispositivo: string; plataforma: string } {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const plataforma = Capacitor.getPlatform();

  let navegador = 'Navegador';
  if (/Edg\//.test(ua)) navegador = 'Edge';
  else if (/Chrome\//.test(ua) && !/Edg\//.test(ua)) navegador = 'Chrome';
  else if (/Firefox\//.test(ua)) navegador = 'Firefox';
  else if (/Safari\//.test(ua) && !/Chrome\//.test(ua)) navegador = 'Safari';

  let sistema = plataforma === 'web' ? 'Equipo' : plataforma;
  if (/Android/i.test(ua)) sistema = 'Android';
  else if (/iPhone|iPad|iPod/i.test(ua)) sistema = 'iOS';
  else if (/Windows/i.test(ua)) sistema = 'Windows';
  else if (/Mac OS X/i.test(ua)) sistema = 'macOS';
  else if (/Linux/i.test(ua)) sistema = 'Linux';

  return { dispositivo: `${navegador} · ${sistema}`, plataforma };
}

@Injectable({ providedIn: 'root' })
export class SessionService {
  private docSeguridad(uid: string) {
    return doc(db, 'usuarios', uid, 'datos', 'seguridad');
  }

  private colSesiones(uid: string) {
    return collection(db, 'usuarios', uid, 'sesiones');
  }

  private docSesion(uid: string, sessionId: string) {
    return doc(db, 'usuarios', uid, 'sesiones', sessionId);
  }

  // guarda un ID único por dispositivo usando Preferences (no Local Storage)
  async obtenerSesionActualId(): Promise<string> {
    const { value } = await Preferences.get({ key: CLAVE_SESION_ID });
    if (value) return value;
    const nuevo = generarId();
    await Preferences.set({ key: CLAVE_SESION_ID, value: nuevo });
    return nuevo;
  }

  // registra el ingreso; primero intenta /api/notify-login (Vercel) y si no está disponible valida en Firestore
  async registrarIngreso(uid: string, email: string | null): Promise<ResultadoRegistroSesion> {
    const sessionId = await this.obtenerSesionActualId();
    const { dispositivo, plataforma } = detectarDispositivo();

    // intento con el backend de Vercel (lee IP real y envía correo si aplica)
    const respuestaApi = await this.intentarNotifyLogin(sessionId, dispositivo, plataforma);
    if (respuestaApi) return respuestaApi;

    try {
      const modo = await this.obtenerModoAcceso();
      const sesiones = await this.listarSesiones();

      if (modo === 'unico') {
        // las sesiones vencidas ya no bloquean el ingreso
        const limite = Date.now() - environment.sesionMaxHoras * 60 * 60 * 1000;
        const otraActiva = sesiones.some(
          s => s.activa && s.id !== sessionId && s.creada > limite
        );
        if (otraActiva) {
          return {
            permitido: false,
            motivo: 'Tu cuenta tiene el modo de un solo dispositivo activo y hay otra sesión abierta.'
          };
        }
      }

      const ahora = Date.now();
      const previa = sesiones.find(s => s.id === sessionId);
      const registro: SesionDispositivo = {
        id: sessionId,
        uid,
        email,
        dispositivo,
        plataforma,
        ip: previa?.ip ?? 'No disponible (local)',
        ciudad: previa?.ciudad ?? '',
        creada: ahora,
        ultimaActividad: ahora,
        activa: true
      };
      await conTiempo(setDoc(this.docSesion(uid, sessionId), registro));
      return { permitido: true, alertaCorreo: false };
    } catch (error) {
      // si no hay red, no se bloquea el acceso offline
      console.error('[sesiones] no se pudo registrar la sesión:', error);
      return { permitido: true };
    }
  }

  private async intentarNotifyLogin(
    sessionId: string,
    dispositivo: string,
    plataforma: string
  ): Promise<ResultadoRegistroSesion | null> {
    if (typeof window === 'undefined') return null;
    const esNativa = Capacitor.isNativePlatform();
    // en el APK el hostname también es localhost, por eso se revisa primero la plataforma
    const esLocal = !esNativa && ['localhost', '127.0.0.1'].includes(window.location.hostname);
    if (esLocal) return null;

    const token = await auth.currentUser?.getIdToken();
    if (!token) return null;

    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 12000);
      const resp = await fetch(`${esNativa ? URL_WEB : ''}/api/notify-login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ sessionId, dispositivo, plataforma }),
        signal: ctrl.signal
      });
      clearTimeout(timer);

      if (resp.status === 409) {
        const datos = (await resp.json().catch(() => ({}))) as { error?: string };
        return {
          permitido: false,
          motivo:
            datos.error ??
            'Tu cuenta tiene el modo de un solo dispositivo activo y hay otra sesión abierta.'
        };
      }
      if (resp.ok) {
        const datos = (await resp.json().catch(() => ({}))) as { alertaCorreo?: boolean };
        return { permitido: true, alertaCorreo: Boolean(datos.alertaCorreo) };
      }
    } catch {
      // si el endpoint aún no está desplegado, usa Firestore directo
    }
    return null;
  }

  async listarSesiones(): Promise<SesionDispositivo[]> {
    const uid = auth.currentUser?.uid;
    if (!uid) return [];
    const snap = await conTiempo(getDocs(this.colSesiones(uid)));
    const lista = snap.docs.map(d => d.data() as SesionDispositivo);
    return lista.sort((a, b) => {
      if (a.activa !== b.activa) return a.activa ? -1 : 1;
      return b.ultimaActividad - a.ultimaActividad;
    });
  }

  async esSesionActualActiva(): Promise<boolean> {
    const uid = auth.currentUser?.uid;
    if (!uid) return false;
    const sessionId = await this.obtenerSesionActualId();

    try {
      const snap = await conTiempo(getDoc(this.docSesion(uid, sessionId)), 3500);
      if (!snap.exists()) return true;
      const datos = snap.data() as SesionDispositivo;
      return datos.activa !== false;
    } catch {
      // sin conexión se permite seguir usando la app offline
      return true;
    }
  }

  // avisa en el momento en que otro dispositivo cierra esta sesión
  async vigilarSesionActual(uid: string, alCerrar: () => void): Promise<() => void> {
    const sessionId = await this.obtenerSesionActualId();
    let estabaActiva = false;
    return onSnapshot(
      this.docSesion(uid, sessionId),
      snap => {
        const activa = snap.data()?.['activa'];
        if (activa === true) estabaActiva = true;
        else if (activa === false && estabaActiva) alCerrar();
      },
      error => console.error('[sesiones] no se pudo vigilar la sesión:', error)
    );
  }

  async cerrarSesionActual(): Promise<void> {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const sessionId = await this.obtenerSesionActualId();
    try {
      await conTiempo(
        updateDoc(this.docSesion(uid, sessionId), {
          activa: false,
          ultimaActividad: Date.now()
        }),
        3000
      );
    } catch {
      // si no hay red o aún no existía el doc, continúa con signOut
    }
  }

  async cerrarSesionRemota(sessionId: string): Promise<void> {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    await conTiempo(
      updateDoc(this.docSesion(uid, sessionId), {
        activa: false,
        ultimaActividad: Date.now()
      })
    );
  }

  async cerrarOtrasSesiones(): Promise<number> {
    const actualId = await this.obtenerSesionActualId();
    const sesiones = await this.listarSesiones();
    const otras = sesiones.filter(s => s.activa && s.id !== actualId);
    await Promise.all(otras.map(s => this.cerrarSesionRemota(s.id)));
    return otras.length;
  }

  async obtenerModoAcceso(): Promise<ModoAcceso> {
    const uid = auth.currentUser?.uid;
    if (!uid) return 'varios';
    try {
      const snap = await conTiempo(getDoc(this.docSeguridad(uid)), 3500);
      if (!snap.exists()) return 'varios';
      const datos = snap.data() as Partial<ConfigSeguridad>;
      return datos.modoAcceso === 'unico' ? 'unico' : 'varios';
    } catch {
      return 'varios';
    }
  }

  async cambiarModoAcceso(modoAcceso: ModoAcceso): Promise<void> {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const config: ConfigSeguridad = { modoAcceso, modificado: Date.now() };
    await conTiempo(setDoc(this.docSeguridad(uid), config, { merge: true }));
  }
}