import { Injectable } from '@angular/core';
import { SecureStorage } from '@aparajita/capacitor-secure-storage';

const CLAVE_TOKEN = 'token-sesion';

// aquí solo se guarda el token
@Injectable({ providedIn: 'root' })
export class StorageService {
  async guardarToken(token: string): Promise<void> {
    await SecureStorage.set(CLAVE_TOKEN, token);
  }

  async leerToken(): Promise<string | null> {
    try {
      const valor = await SecureStorage.get(CLAVE_TOKEN);
      return typeof valor === 'string' ? valor : null;
    } catch {
      return null;
    }
  }

  async borrarToken(): Promise<void> {
    try {
      await SecureStorage.remove(CLAVE_TOKEN);
    } catch {
      // si no había token, no pasa nada
    }
  }
}