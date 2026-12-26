import type { Bloque, Casilla, Comando, Condicion, RetoTablero } from '../models/reto';

import { paso } from './trig';

export interface Estado {
  x: number;
  y: number;
  dir: number; // grados; no se normaliza para que el giro se anime suave
  choque: boolean;
  indiceBloque: number; // índice del bloque principal que se ejecutó (-1 = inicio)
}

export type Resultado = 'meta' | 'choque' | 'incompleto';

const MAX_PASOS = 100;

const mismaCasilla = (a: Casilla, b: Casilla) => a.x === b.x && a.y === b.y;

function hayObstaculoDelante(reto: RetoTablero, actual: Estado): boolean {
  const { dx, dy } = paso(actual.dir);
  const siguiente = { x: actual.x + dx, y: actual.y + dy };
  const fuera =
    siguiente.x < 0 || siguiente.y < 0 || siguiente.x >= reto.columnas || siguiente.y >= reto.filas;
  return fuera || reto.obstaculos.some(o => mismaCasilla(o, siguiente));
}

function cumpleCondicion(reto: RetoTablero, actual: Estado, condicion: Condicion): boolean {
  const obstaculo = hayObstaculoDelante(reto, actual);
  return condicion === 'hay-obstaculo' ? obstaculo : !obstaculo;
}

function aplicarComando(reto: RetoTablero, actual: Estado, comando: Comando, indiceBloque: number): Estado {
  if (comando === 'izquierda') {
    return { ...actual, dir: actual.dir + 90, choque: false, indiceBloque };
  }
  if (comando === 'derecha') {
    return { ...actual, dir: actual.dir - 90, choque: false, indiceBloque };
  }
  // aquí se usa la trigonometría: cos y sin del ángulo dan hacia dónde avanza
  if (hayObstaculoDelante(reto, actual)) {
    return { ...actual, choque: true, indiceBloque };
  }
  const { dx, dy } = paso(actual.dir);
  return { ...actual, x: actual.x + dx, y: actual.y + dy, choque: false, indiceBloque };
}

// ejecuta un programa (con bloques simples, repetir y condicional si) paso a paso
export function simularBloques(
  reto: RetoTablero,
  programa: Bloque[]
): { estados: Estado[]; resultado: Resultado } {
  let actual: Estado = { ...reto.inicio, choque: false, indiceBloque: -1 };
  const estados: Estado[] = [actual];

  const ejecutarPaso = (comando: Comando, indiceBloque: number): boolean => {
    if (estados.length > MAX_PASOS) return false;
    actual = aplicarComando(reto, actual, comando, indiceBloque);
    estados.push(actual);
    return !actual.choque;
  };

  for (let i = 0; i < programa.length; i++) {
    const bloque = programa[i];

    if (bloque.tipo === 'simple') {
      if (!ejecutarPaso(bloque.comando, i)) {
        return { estados, resultado: 'choque' };
      }
    } else if (bloque.tipo === 'repetir') {
      const veces = Math.max(0, Math.min(bloque.veces, 10));
      for (let v = 0; v < veces; v++) {
        for (const cmd of bloque.cuerpo) {
          if (!ejecutarPaso(cmd, i)) {
            return { estados, resultado: 'choque' };
          }
        }
      }
    } else {
      if (cumpleCondicion(reto, actual, bloque.condicion)) {
        if (!ejecutarPaso(bloque.entonces, i)) {
          return { estados, resultado: 'choque' };
        }
      }
    }
  }

  return { estados, resultado: mismaCasilla(actual, reto.meta) ? 'meta' : 'incompleto' };
}

// versión simple compatible con listas de Comando
export function simular(
  reto: RetoTablero,
  programa: Comando[]
): { estados: Estado[]; resultado: Resultado } {
  return simularBloques(
    reto,
    programa.map(comando => ({ tipo: 'simple', comando }))
  );
}

// 3 estrellas si usa los bloques justos, 2 si se pasa por poco, 1 si llega de cualquier forma
export function calcularEstrellas(bloques: number, optimo: number): number {
  if (bloques <= optimo) return 3;
  if (bloques <= optimo + 2) return 2;
  return 1;
}

export function verificarOrden(actualIds: string[], correctosIds: string[]): {
  correcto: boolean;
  aciertos: number;
} {
  let aciertos = 0;
  for (let i = 0; i < correctosIds.length; i++) {
    if (actualIds[i] === correctosIds[i]) aciertos++;
  }
  return { correcto: aciertos === correctosIds.length, aciertos };
}

export function verificarPatron(respuesta: string[], solucion: string[]): boolean {
  if (respuesta.length !== solucion.length) return false;
  return solucion.every((simbolo, i) => respuesta[i] === simbolo);
}
