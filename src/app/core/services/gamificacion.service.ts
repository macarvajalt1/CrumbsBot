import { Injectable, inject } from '@angular/core';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { AuthService } from './auth.service';
import { SqliteService } from './sqlite.service';
import { PERFIL_JUEGO_INICIAL, SKINS_TIENDA, type JuegoPerfil } from '../models/juego-perfil';

@Injectable({ providedIn: 'root' })
export class GamificacionService {
  private readonly auth = inject(AuthService);
  private readonly sqlite = inject(SqliteService);
  private preparado: Promise<void> | null = null;

  private preparar(): Promise<void> {
    this.preparado ??= this.sqlite.ejecutar(`CREATE TABLE IF NOT EXISTS perfil_juego (
      uid TEXT PRIMARY KEY NOT NULL, monedas INTEGER NOT NULL, experiencia INTEGER NOT NULL,
      retos_completados TEXT NOT NULL, medallas TEXT NOT NULL,
      skins_desbloqueadas TEXT NOT NULL, modificado INTEGER NOT NULL
    )`).catch(error => { this.preparado = null; throw error; });
    return this.preparado;
  }

  private documento(uid: string) { return doc(db, 'usuarios', uid, 'datos', 'juego'); }

  async cargar(): Promise<JuegoPerfil> {
    const uid = this.auth.usuario()?.uid;
    if (!uid) return { ...PERFIL_JUEGO_INICIAL };
    await this.preparar();
    const local = await this.leerLocal(uid);
    try {
      const snap = await getDoc(this.documento(uid));
      if (snap.exists()) {
        const datos = snap.data() as Partial<JuegoPerfil> & { modificado?: number };
        const nube = this.normalizar(datos);
        if (!local || (datos.modificado ?? 0) > local.modificado) {
          await this.guardarLocal(uid, nube);
          return nube;
        }
        await this.subir(uid, local.perfil);
      } else if (local) await this.subir(uid, local.perfil);
    } catch (error) { console.warn('[juego] Sincronización pendiente; se conserva SQLite.', error); }
    return local?.perfil ?? { ...PERFIL_JUEGO_INICIAL };
  }

  async registrarReto(retoId: string): Promise<JuegoPerfil> {
    const perfil = await this.cargar();
    if (perfil.retosCompletados.includes(retoId)) return perfil;
    perfil.retosCompletados = [...perfil.retosCompletados, retoId];
    perfil.monedas += 20;
    perfil.experiencia += 50;
    if (!perfil.medallas.includes('primer-reto')) perfil.medallas.push('primer-reto');
    if (perfil.experiencia >= 200 && !perfil.medallas.includes('aprendiz')) perfil.medallas.push('aprendiz');
    await this.guardar(perfil);
    return perfil;
  }

  async comprarSkin(skinId: string): Promise<{ ok: boolean; mensaje: string; perfil: JuegoPerfil }> {
    const perfil = await this.cargar();
    const skin = SKINS_TIENDA.find(item => item.id === skinId);
    if (!skin) return { ok: false, mensaje: 'No encontramos esta skin.', perfil };
    if (perfil.skinsDesbloqueadas.includes(skinId)) return { ok: false, mensaje: 'Ya tienes esta skin.', perfil };
    if (perfil.monedas < skin.precio) return { ok: false, mensaje: 'No tienes suficientes monedas.', perfil };
    perfil.monedas -= skin.precio;
    perfil.skinsDesbloqueadas = [...perfil.skinsDesbloqueadas, skinId];
    await this.guardar(perfil);
    return { ok: true, mensaje: `¡Compraste ${skin.nombre}!`, perfil };
  }

  async guardar(perfil: JuegoPerfil): Promise<void> {
    const uid = this.auth.usuario()?.uid;
    if (!uid) throw new Error('Inicia sesión para guardar tu progreso.');
    await this.preparar();
    await this.guardarLocal(uid, perfil);
    try { await this.subir(uid, perfil); }
    catch (error) { console.warn('[juego] Guardado local; sincronización pendiente.', error); }
  }

  private normalizar(d: Partial<JuegoPerfil>): JuegoPerfil {
    return { monedas: Math.max(0, Number(d.monedas ?? 0)), experiencia: Math.max(0, Number(d.experiencia ?? 0)),
      retosCompletados: Array.isArray(d.retosCompletados) ? d.retosCompletados : [],
      medallas: Array.isArray(d.medallas) ? d.medallas : [],
      skinsDesbloqueadas: Array.isArray(d.skinsDesbloqueadas) ? d.skinsDesbloqueadas : ['clasico'] };
  }

  private async leerLocal(uid: string): Promise<{ perfil: JuegoPerfil; modificado: number } | null> {
    const filas = await this.sqlite.consultar<{ monedas: number; experiencia: number; retos_completados: string; medallas: string; skins_desbloqueadas: string; modificado: number }>(
      'SELECT monedas, experiencia, retos_completados, medallas, skins_desbloqueadas, modificado FROM perfil_juego WHERE uid = ?', [uid]);
    const f = filas[0];
    if (!f) return null;
    try { return { perfil: this.normalizar({ monedas: f.monedas, experiencia: f.experiencia,
      retosCompletados: JSON.parse(f.retos_completados), medallas: JSON.parse(f.medallas),
      skinsDesbloqueadas: JSON.parse(f.skins_desbloqueadas) }), modificado: f.modificado }; }
    catch { return null; }
  }

  private async guardarLocal(uid: string, p: JuegoPerfil): Promise<void> {
    await this.sqlite.ejecutar(`INSERT INTO perfil_juego (uid, monedas, experiencia, retos_completados, medallas, skins_desbloqueadas, modificado)
      VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(uid) DO UPDATE SET monedas=excluded.monedas,
      experiencia=excluded.experiencia, retos_completados=excluded.retos_completados,
      medallas=excluded.medallas, skins_desbloqueadas=excluded.skins_desbloqueadas, modificado=excluded.modificado`,
      [uid, p.monedas, p.experiencia, JSON.stringify(p.retosCompletados), JSON.stringify(p.medallas), JSON.stringify(p.skinsDesbloqueadas), Date.now()]);
  }
  private async subir(uid: string, p: JuegoPerfil): Promise<void> {
    await setDoc(this.documento(uid), { ...p, modificado: Date.now() }, { merge: true });
  }
}
