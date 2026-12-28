import { Injectable, inject } from '@angular/core';

import { RETOS, type ProgresoReto, type Reto } from '../models/reto';

import { AuthService } from './auth.service';
import { SqliteService } from './sqlite.service';
import { GamificacionService } from './gamificacion.service';

export interface RetoConProgreso {
  reto: Reto;
  estrellas: number;
  desbloqueado: boolean;
  motivoBloqueo: string | null;
}

@Injectable({ providedIn: 'root' })
export class RetosService {
  private readonly sqlite = inject(SqliteService);
  private readonly auth = inject(AuthService);
  private readonly juego = inject(GamificacionService);

  buscar(id: string): Reto | undefined {
    return RETOS.find(r => r.id === id);
  }

  // la lista sin consultar SQLite, para mostrarla de inmediato
  listarSinProgreso(): RetoConProgreso[] {
    return this.construirLista(new Map());
  }

  // lista los retos con sus estrellas y reglas de desbloqueo por estrellas + reto anterior
  async listar(): Promise<RetoConProgreso[]> {
    const progreso = await this.leerProgreso();
    await this.pagarPendientes(progreso);
    return this.construirLista(progreso);
  }

  totalEstrellasMaximas(): number {
    return RETOS.length * 3;
  }

  // guarda el resultado; si ya existía, conserva las mejores estrellas y el menor número de bloques
  async guardarResultado(retoId: string, bloques: number, estrellas: number): Promise<boolean> {
    const uid = this.auth.usuario()?.uid;
    if (!uid) return false;

    try {
      const existente = await this.sqlite.consultar<{ reto_id: string }>(
        'SELECT reto_id FROM progreso WHERE uid = ? AND reto_id = ?', [uid, retoId]
      );
      await this.sqlite.ejecutar(
        `INSERT INTO progreso (uid, reto_id, estrellas, mejor_pasos, fecha)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(uid, reto_id) DO UPDATE SET
           estrellas   = MAX(estrellas, excluded.estrellas),
           mejor_pasos = MIN(mejor_pasos, excluded.mejor_pasos),
           fecha       = excluded.fecha`,
        [uid, retoId, estrellas, bloques, Date.now()]
      );
      if (existente.length === 0) await this.juego.registrarReto(retoId);
      return true;
    } catch (error) {
      console.error('No se pudo guardar el progreso en SQLite:', error);
      return false;
    }
  }

  // paga los retos que se completaron antes de que existieran las monedas
  private async pagarPendientes(progreso: Map<string, number>): Promise<void> {
    if (progreso.size === 0) return;
    try {
      const { retosCompletados } = await this.juego.cargar();
      for (const [id, estrellas] of progreso) {
        if (estrellas > 0 && !retosCompletados.includes(id)) await this.juego.registrarReto(id);
      }
    } catch (error) {
      console.warn('[juego] No se pudieron entregar monedas pendientes:', error);
    }
  }

  private construirLista(progreso: Map<string, number>): RetoConProgreso[] {
    let totalEstrellas = 0;
    for (const estrellas of progreso.values()) {
      totalEstrellas += estrellas;
    }

    return RETOS.map((reto, i) => {
      const estrellas = progreso.get(reto.id) ?? 0;
      const anteriorOk = i === 0 || (progreso.get(RETOS[i - 1].id) ?? 0) > 0;
      const estrellasOk = totalEstrellas >= reto.estrellasRequeridas;
      const desbloqueado = anteriorOk && estrellasOk;

      let motivoBloqueo: string | null = null;
      if (!estrellasOk) {
        motivoBloqueo = `Necesitas ${reto.estrellasRequeridas} ☆ para entrar`;
      } else if (!anteriorOk) {
        motivoBloqueo = 'Completa el reto anterior';
      }

      return { reto, estrellas, desbloqueado, motivoBloqueo };
    });
  }

  private async leerProgreso(): Promise<Map<string, number>> {
    const uid = this.auth.usuario()?.uid;
    if (!uid) return new Map();

    try {
      const filas = await this.sqlite.consultar<ProgresoReto>(
        'SELECT reto_id, estrellas, mejor_pasos FROM progreso WHERE uid = ?',
        [uid]
      );
      return new Map(filas.map(f => [f.reto_id, f.estrellas]));
    } catch (error) {
      console.error('No se pudo leer el progreso de SQLite:', error);
      return new Map();
    }
  }
}
