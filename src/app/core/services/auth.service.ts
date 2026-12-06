import { Injectable, inject, signal } from '@angular/core';
import {
  createUserWithEmailAndPassword,
  onIdTokenChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User
} from 'firebase/auth';

import { environment } from '../../../environments/environment';
import { auth } from '../firebase';
import type { Usuario } from '../models/usuario';

import { StorageService } from './storage.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly storage = inject(StorageService);

  private readonly _usuario = signal<Usuario | null>(null);
  readonly usuario = this._usuario.asReadonly();

  private userFirebase: User | null = null;
  private readonly listo: Promise<void>;

  constructor() {
    // se ejecuta al entrar, al salir y cada vez que se renueva el token
    this.listo = new Promise<void>(resolve => {
      onIdTokenChanged(auth, async user => {
        this.userFirebase = user;
        this._usuario.set(user ? { uid: user.uid, email: user.email } : null);

        if (user) {
          await this.storage.guardarToken(await user.getIdToken());
        } else {
          await this.storage.borrarToken();
        }
        resolve();
      });
    });
  }

  // los guards esperan a que Firebase revise si hay sesión
  esperarListo(): Promise<void> {
    return this.listo;
  }

  async iniciarSesion(correo: string, clave: string): Promise<void> {
    await signInWithEmailAndPassword(auth, correo, clave);
  }

  async registrar(correo: string, clave: string): Promise<void> {
    await createUserWithEmailAndPassword(auth, correo, clave);
  }

  async recuperarClave(correo: string): Promise<void> {
    await sendPasswordResetEmail(auth, correo);
  }

  async cerrarSesion(): Promise<void> {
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