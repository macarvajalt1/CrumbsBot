import { Injectable, inject } from '@angular/core';

import { RETOS, type ProgresoReto, type Reto } from '../models/reto';

import { AuthService } from './auth.service';
import { SqliteService } from './sqlite.service';

export interface RetoConProgreso {
  reto: Reto;
  estrellas: number;
  desbloqueado: boolean;
}

@Injectable({ providedIn: 'root' })
export class RetosService {
  private readonly sqlite = inject(SqliteService);
  private readonly auth = inject(AuthService);

  buscar(id: string): Reto | undefined {
    return RETOS.find(r => r.id === id);
  }

  // la lista sin consultar SQLite, para mostrarla de inmediato
  listarSinProgreso(): RetoConProgreso[] {
    return RETOS.map((reto, i) => ({ reto, estrellas: 0, desbloqueado: i === 0 }));
  }

  // lista los retos con sus estrellas; un reto se desbloquea al ganar al menos 1 estrella en el anterior
  async listar(): Promise<RetoConProgreso[]> {
    const progreso = await this.leerProgreso();
    return RETOS.map((reto, i) => {
      const estrellas = progreso.get(reto.id) ?? 0;
      const anterior = i === 0 ? 1 : (progreso.get(RETOS[i - 1].id) ?? 0);
      return { reto, estrellas, desbloqueado: anterior > 0 };
    });
  }

  // guarda el resultado; si ya existía, conserva las mejores estrellas y el menor número de bloques
  async guardarResultado(retoId: string, bloques: number, estrellas: number): Promise<boolean> {
    const uid = this.auth.usuario()?.uid;
    if (!uid) return false;

    try {
      await this.sqlite.ejecutar(
        `INSERT INTO progreso (uid, reto_id, estrellas, mejor_pasos, fecha)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(uid, reto_id) DO UPDATE SET
           estrellas   = MAX(estrellas, excluded.estrellas),
           mejor_pasos = MIN(mejor_pasos, excluded.mejor_pasos),
           fecha       = excluded.fecha`,
        [uid, retoId, estrellas, bloques, Date.now()]
      );
      return true;
    } catch (error) {
      console.error('No se pudo guardar el progreso en SQLite:', error);
      return false;
    }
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
