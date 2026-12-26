import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  createUserWithEmailAndPassword,
  onIdTokenChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';

import { environment } from '../../../environments/environment';
import { auth, db } from '../firebase';
import type { Usuario } from '../models/usuario';
import { conTiempo } from '../utils/con-tiempo';

import { SessionService } from './session.service';
import { StorageService } from './storage.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly storage = inject(StorageService);
  private readonly sesiones = inject(SessionService);

  private readonly _usuario = signal<Usuario | null>(null);
  readonly usuario = this._usuario.asReadonly();

  private readonly router = inject(Router);

  private userFirebase: User | null = null;
  private uidVigilado: string | null = null;
  private dejarDeVigilar: (() => void) | null = null;
  private readonly listo: Promise<void>;

  constructor() {
    // se ejecuta al entrar, al salir y cada vez que se renueva el token
    this.listo = new Promise<void>(resolve => {
      onIdTokenChanged(auth, async user => {
        this.userFirebase = user;
        void this.vigilar(user?.uid ?? null);
        this._usuario.set(
          user ? { uid: user.uid, email: user.email, nombre: user.displayName } : null
        );

        if (user) {
          await this.storage.guardarToken(await user.getIdToken());
        } else {
          await this.storage.borrarToken();
        }
        resolve();
      });
    });
  }

  private async vigilar(uid: string | null): Promise<void> {
    if (uid === this.uidVigilado) return;
    this.detenerVigilancia();
    this.uidVigilado = uid;
    if (!uid) return;
    const detener = await this.sesiones.vigilarSesionActual(uid, () => void this.expulsar());
    // si el usuario cambió mientras tanto, esta escucha ya no sirve
    if (this.uidVigilado === uid) this.dejarDeVigilar = detener;
    else detener();
  }

  private detenerVigilancia(): void {
    this.dejarDeVigilar?.();
    this.dejarDeVigilar = null;
    this.uidVigilado = null;
  }

  private async expulsar(): Promise<void> {
    this.detenerVigilancia();
    await signOut(auth);
    await this.router.navigate(['/login'], {
      queryParams: { motivo: 'cerrada' },
      replaceUrl: true
    });
  }

  // los guards esperan a que Firebase revise si hay sesión
  esperarListo(): Promise<void> {
    return this.listo;
  }

  async iniciarSesion(correo: string, clave: string): Promise<void> {
    const cred = await signInWithEmailAndPassword(auth, correo, clave);
    const resultado = await this.sesiones.registrarIngreso(cred.user.uid, cred.user.email);
    if (!resultado.permitido) {
      await signOut(auth);
      throw new Error(
        resultado.motivo ?? 'No se pudo iniciar sesión por la configuración de dispositivos.'
      );
    }
  }

  async registrar(correo: string, clave: string, nombre?: string): Promise<void> {
    const cred = await createUserWithEmailAndPassword(auth, correo, clave);
    const nombreLimpio = nombre?.trim() ?? '';
    if (nombreLimpio) {
      await this.guardarNombreEnUsuario(cred.user, nombreLimpio);
    }
    await this.sesiones.registrarIngreso(cred.user.uid, cred.user.email);
  }

  async actualizarNombre(nombre: string): Promise<boolean> {
    const nombreLimpio = nombre.trim();
    if (!this.userFirebase || nombreLimpio.length < 2) return false;
    return this.guardarNombreEnUsuario(this.userFirebase, nombreLimpio);
  }

  private async guardarNombreEnUsuario(user: User, nombreLimpio: string): Promise<boolean> {
    await updateProfile(user, { displayName: nombreLimpio });
    this._usuario.set({
      uid: user.uid,
      email: user.email,
      nombre: nombreLimpio
    });

    // guarda también el perfil en Firestore sin bloquear si no hay conexión
    try {
      await conTiempo(
        setDoc(
          doc(db, 'usuarios', user.uid, 'datos', 'perfil'),
          { nombre: nombreLimpio, email: user.email, modificado: Date.now() },
          { merge: true }
        )
      );
      return true;
    } catch (error) {
      console.error('No se pudo guardar el perfil en Firestore:', error);
      return false;
    }
  }

  async recuperarClave(correo: string): Promise<void> {
    await sendPasswordResetEmail(auth, correo);
  }

  async cerrarSesion(): Promise<void> {
    // se detiene antes para no confundir una salida normal con un cierre remoto
    this.detenerVigilancia();
    await this.sesiones.cerrarSesionActual();
    await signOut(auth);
  }

  // compara la hora del último ingreso con el máximo de horas permitido
  async sesionVigente(): Promise<boolean> {
    if (!this.userFirebase) return false;
    const { authTime } = await this.userFirebase.getIdTokenResult();
    const maximo = environment.sesionMaxHoras * 60 * 60 * 1000;
    return Date.now() - Date.parse(authTime) < maximo;
  }

  async obtenerToken(): Promise<string | null> {
    return this.userFirebase ? this.userFirebase.getIdToken() : null;
  }

  traducirError(error: unknown): string {
    const codigo = (error as { code?: string })?.code ?? '';
    if (!codigo && error instanceof Error && error.message) {
      return error.message;
    }
    switch (codigo) {
      case 'auth/invalid-email':
        return 'El correo no es válido.';
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Correo o contraseña incorrectos.';
      case 'auth/email-already-in-use':
        return 'Ya existe una cuenta con ese correo.';
      case 'auth/weak-password':
        return 'La contraseña debe tener al menos 6 caracteres.';
      case 'auth/too-many-requests':
        return 'Demasiados intentos, espera unos minutos.';
      case 'auth/network-request-failed':
        return 'No hay conexión a internet.';
      default:
        return `Ocurrió un error (${codigo || 'sin código'}).`;
    }
  }
}