import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection, type SQLiteDBConnection } from '@capacitor-community/sqlite';

import { conTiempo } from '../utils/con-tiempo';

const NOMBRE_BD = 'crumbsbot';

// las tablas se crean solo si todavía no existen
const ESQUEMA = `
  CREATE TABLE IF NOT EXISTS progreso (
    uid          TEXT    NOT NULL,
    reto_id      TEXT    NOT NULL,
    estrellas    INTEGER NOT NULL,
    mejor_pasos  INTEGER NOT NULL,
    fecha        INTEGER NOT NULL,
    PRIMARY KEY (uid, reto_id)
  );
`;

// único lugar de la app que habla con SQLite
@Injectable({ providedIn: 'root' })
export class SqliteService {
  private readonly sqlite = new SQLiteConnection(CapacitorSQLite);
  private readonly esWeb = Capacitor.getPlatform() === 'web';
  private conexion: Promise<SQLiteDBConnection> | null = null;

  // se abre una sola vez; las demás llamadas reutilizan la misma conexión
  private abrir(): Promise<SQLiteDBConnection> {
    // si SQLite no responde en 20 segundos se corta, para que la app no se quede esperando
    this.conexion ??= conTiempo(this.crearConexion(), 20000).catch(error => {
      this.conexion = null; // la próxima vez se vuelve a intentar
      throw error;
    });
    return this.conexion;
  }

  private async crearConexion(): Promise<SQLiteDBConnection> {
    try {
      if (this.esWeb) {
        // espera a que el componente <jeep-sqlite> termine de cargarse
        const el = document.querySelector('jeep-sqlite') as
          (HTMLElement & { componentOnReady?: () => Promise<void> }) | null;
        await el?.componentOnReady?.();
        await this.sqlite.initWebStore();
      }

      const consistente = (await this.sqlite.checkConnectionsConsistency()).result;
      const existe = (await this.sqlite.isConnection(NOMBRE_BD, false)).result;

      const bd =
        consistente && existe
          ? await this.sqlite.retrieveConnection(NOMBRE_BD, false)
          : await this.sqlite.createConnection(NOMBRE_BD, false, 'no-encryption', 1, false);

      await bd.open();
      await bd.execute(ESQUEMA);
      await this.guardarWeb();
      return bd;
    } catch (error) {
      console.error('[sqlite] falló la apertura:', error);
      this.conexion = null; // si falló, la próxima vez se vuelve a intentar
      throw error;
    }
  }

  // INSERT, UPDATE, DELETE
  async ejecutar(sql: string, valores: unknown[] = []): Promise<void> {
    const bd = await this.abrir();
    await bd.run(sql, valores);
    await this.guardarWeb();
  }

  // SELECT
  async consultar<T>(sql: string, valores: unknown[] = []): Promise<T[]> {
    const bd = await this.abrir();
    const resultado = await bd.query(sql, valores);
    return (resultado.values ?? []) as T[];
  }

  // en el navegador la base vive en memoria; hay que volcarla para que sobreviva al recargar
  private async guardarWeb(): Promise<void> {
    if (this.esWeb) await this.sqlite.saveToStore(NOMBRE_BD);
  }
}
