import type { Casilla, Comando, Reto } from '../models/reto';

import { paso } from './trig';

export interface Estado {
  x: number;
  y: number;
  dir: number; // grados; no se normaliza para que el giro se anime suave
  choque: boolean;
}

export type Resultado = 'meta' | 'choque' | 'incompleto';

const mismaCasilla = (a: Casilla, b: Casilla) => a.x === b.x && a.y === b.y;

// ejecuta el programa y devuelve el estado del robot después de cada bloque
export function simular(reto: Reto, programa: Comando[]): { estados: Estado[]; resultado: Resultado } {
  let actual: Estado = { ...reto.inicio, choque: false };
  const estados: Estado[] = [actual];

  for (const comando of programa) {
    if (comando === 'izquierda') {
      actual = { ...actual, dir: actual.dir + 90 };
    } else if (comando === 'derecha') {
      actual = { ...actual, dir: actual.dir - 90 };
    } else {
      // aquí se usa la trigonometría: cos y sin del ángulo dan hacia dónde avanza
      const { dx, dy } = paso(actual.dir);
      const siguiente = { x: actual.x + dx, y: actual.y + dy };
      const fuera =
        siguiente.x < 0 || siguiente.y < 0 || siguiente.x >= reto.columnas || siguiente.y >= reto.filas;
      const roca = reto.obstaculos.some(o => mismaCasilla(o, siguiente));

      if (fuera || roca) {
        estados.push({ ...actual, choque: true });
        return { estados, resultado: 'choque' };
      }
      actual = { ...actual, ...siguiente };
    }
    estados.push(actual);
  }

  return { estados, resultado: mismaCasilla(actual, reto.meta) ? 'meta' : 'incompleto' };
}

// 3 estrellas si usa los bloques justos, 2 si se pasa por poco, 1 si llega de cualquier forma
export function calcularEstrellas(bloques: number, optimo: number): number {
  if (bloques <= optimo) return 3;
  if (bloques <= optimo + 2) return 2;
  return 1;
}
