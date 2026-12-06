export type Comando = 'avanzar' | 'izquierda' | 'derecha';

export interface Casilla {
  x: number; // columna, desde 0 (izquierda)
  y: number; // fila, desde 0 (arriba)
}

export interface Reto {
  id: string;
  titulo: string;
  pilar: string; // pilar del Pensamiento Computacional que trabaja
  descripcion: string;
  columnas: number;
  filas: number;
  inicio: Casilla & { dir: number }; // dir en grados: 0 = derecha, 90 = arriba
  meta: Casilla;
  obstaculos: Casilla[];
  optimo: number; // cantidad mínima de bloques para resolverlo
  maxBloques: number;
}

// progreso guardado en SQLite
export interface ProgresoReto {
  reto_id: string;
  estrellas: number;
  mejor_pasos: number;
}

// los contenidos son de demostración
export const RETOS: Reto[] = [
  {
    id: 'primer-paso',
    titulo: 'Primer paso',
    pilar: 'Algoritmos',
    descripcion: 'Ordena los bloques para que el robot llegue a la bandera.',
    columnas: 4, filas: 4,
    inicio: { x: 0, y: 3, dir: 0 },
    meta: { x: 3, y: 3 },
    obstaculos: [],
    optimo: 3,
    maxBloques: 6
  },
  {
    id: 'la-esquina',
    titulo: 'La esquina',
    pilar: 'Descomposición',
    descripcion: 'Divide el camino en partes: primero un tramo, luego giras y sigues.',
    columnas: 4, filas: 4,
    inicio: { x: 0, y: 3, dir: 0 },
    meta: { x: 3, y: 0 },
    obstaculos: [],
    optimo: 7,
    maxBloques: 10
  },
  {
    id: 'rodea-el-arbol',
    titulo: 'Rodea el árbol',
    pilar: 'Abstracción',
    descripcion: 'Hay obstáculos. Fíjate solo en lo importante y busca otro camino.',
    columnas: 5, filas: 5,
    inicio: { x: 0, y: 4, dir: 0 },
    meta: { x: 4, y: 4 },
    obstaculos: [{ x: 2, y: 4 }, { x: 2, y: 3 }],
    optimo: 11,
    maxBloques: 14
  }
];
