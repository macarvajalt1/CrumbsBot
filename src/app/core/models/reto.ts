export type Comando = 'avanzar' | 'izquierda' | 'derecha';

export type Condicion = 'hay-obstaculo' | 'camino-libre';

export type Bloque =
  | { tipo: 'simple'; comando: Comando }
  | { tipo: 'repetir'; veces: number; cuerpo: Comando[] }
  | { tipo: 'si'; condicion: Condicion; entonces: Comando };

export type TipoReto = 'cuadricula' | 'depurar' | 'ordenar' | 'patron';

export type Pilar = 'Algoritmos' | 'Descomposición' | 'Patrones' | 'Abstracción';

export interface MundoInfo {
  pilar: Pilar;
  ambiente: string;
  icono: string;
  estrellasRequeridas: number;
}

export const MUNDOS: MundoInfo[] = [
  { pilar: 'Algoritmos', ambiente: 'Ciudad', icono: '🏙️', estrellasRequeridas: 0 },
  { pilar: 'Descomposición', ambiente: 'Bosque', icono: '🌲', estrellasRequeridas: 2 },
  { pilar: 'Patrones', ambiente: 'Desierto', icono: '🏜️', estrellasRequeridas: 4 },
  { pilar: 'Abstracción', ambiente: 'Espacio', icono: '🚀', estrellasRequeridas: 6 }
];

export interface Casilla {
  x: number; // columna, desde 0 (izquierda)
  y: number; // fila, desde 0 (arriba)
}

export interface PasoAlgoritmo {
  id: string;
  texto: string;
}

interface RetoBase {
  id: string;
  titulo: string;
  pilar: Pilar;
  tipo: TipoReto;
  descripcion: string;
  pista: string; // ayuda que se muestra tras varios intentos o si el estudiante la pide
  estrellasRequeridas: number; // total de estrellas necesarias para abrir el reto
  esJefe?: boolean;
}

export interface RetoTablero extends RetoBase {
  tipo: 'cuadricula' | 'depurar';
  columnas: number;
  filas: number;
  inicio: Casilla & { dir: number }; // dir en grados: 0 = derecha, 90 = arriba
  meta: Casilla;
  obstaculos: Casilla[];
  optimo: number; // cantidad mínima de bloques para resolverlo
  maxBloques: number;
  permiteRepetir?: boolean;
  permiteCondicional?: boolean;
  programaInicial?: Bloque[]; // solo para 'depurar'
}

export interface RetoOrdenar extends RetoBase {
  tipo: 'ordenar';
  pasosCorrectos: PasoAlgoritmo[];
  pasosIniciales: PasoAlgoritmo[];
}

export interface RetoPatron extends RetoBase {
  tipo: 'patron';
  secuencia: string[];
  faltantes: number;
  opciones: string[];
  solucion: string[];
  explicacion: string;
}

export type Reto = RetoTablero | RetoOrdenar | RetoPatron;

// progreso guardado en SQLite
export interface ProgresoReto {
  reto_id: string;
  estrellas: number;
  mejor_pasos: number;
}

export const bloqueSimple = (comando: Comando): Bloque => ({ tipo: 'simple', comando });

export const bloqueRepetir = (veces: number, cuerpo: Comando[]): Bloque => ({
  tipo: 'repetir',
  veces,
  cuerpo: [...cuerpo]
});

export const bloqueSi = (condicion: Condicion, entonces: Comando): Bloque => ({
  tipo: 'si',
  condicion,
  entonces
});

export const ETIQUETA_COMANDO: Record<Comando, string> = {
  avanzar: '⬆ Avanzar',
  izquierda: '↶ Izquierda',
  derecha: '↷ Derecha'
};

export const ETIQUETA_CONDICION: Record<Condicion, string> = {
  'hay-obstaculo': 'hay obstáculo',
  'camino-libre': 'camino libre'
};

export const ETIQUETA_TIPO: Record<TipoReto, string> = {
  cuadricula: 'Cuadrícula',
  depurar: 'Depurar',
  ordenar: 'Ordenar',
  patron: 'Patrón'
};

export function etiquetaBloque(b: Bloque): string {
  if (b.tipo === 'simple') return ETIQUETA_COMANDO[b.comando];
  if (b.tipo === 'repetir') {
    const cuerpo = b.cuerpo.map(c => ETIQUETA_COMANDO[c].split(' ')[0]).join(' ');
    return `🔁 ×${b.veces} [${cuerpo}]`;
  }
  return `🔀 Si ${ETIQUETA_CONDICION[b.condicion]} → ${ETIQUETA_COMANDO[b.entonces]}`;
}

export function esRetoTablero(reto: Reto): reto is RetoTablero {
  return reto.tipo === 'cuadricula' || reto.tipo === 'depurar';
}

// los contenidos son de demostración; cada mundo combina retos y minijuegos sin opción múltiple
export const RETOS: Reto[] = [
  {
    id: 'primer-paso',
    titulo: 'Primer paso',
    pilar: 'Algoritmos',
    tipo: 'cuadricula',
    descripcion: 'Ordena los bloques para que el robot llegue a la bandera.',
    pista: 'El robot ya mira a la derecha. Solo necesita avanzar 3 casillas.',
    estrellasRequeridas: 0,
    columnas: 4,
    filas: 4,
    inicio: { x: 0, y: 3, dir: 0 },
    meta: { x: 3, y: 3 },
    obstaculos: [],
    optimo: 3,
    maxBloques: 6
  },
  {
    id: 'ordena-la-ruta',
    titulo: 'Ordena el algoritmo',
    pilar: 'Algoritmos',
    tipo: 'ordenar',
    descripcion: 'Ordena los pasos en secuencia para que el robot cruce con seguridad.',
    pista: 'Primero se detiene, luego revisa el camino, después avanza y al final confirma.',
    estrellasRequeridas: 0,
    pasosCorrectos: [
      { id: 'p1', texto: 'Detenerse frente al cruce' },
      { id: 'p2', texto: 'Revisar si el camino está libre' },
      { id: 'p3', texto: 'Avanzar hasta la otra acera' },
      { id: 'p4', texto: 'Confirmar llegada a la meta' }
    ],
    pasosIniciales: [
      { id: 'p3', texto: 'Avanzar hasta la otra acera' },
      { id: 'p1', texto: 'Detenerse frente al cruce' },
      { id: 'p4', texto: 'Confirmar llegada a la meta' },
      { id: 'p2', texto: 'Revisar si el camino está libre' }
    ]
  },
  {
    id: 'la-esquina',
    titulo: 'La esquina',
    pilar: 'Descomposición',
    tipo: 'cuadricula',
    descripcion: 'Divide el camino en partes: primero un tramo, luego giras y sigues.',
    pista: 'Avanza 3 veces, gira a la izquierda para mirar arriba y avanza otras 3 veces.',
    estrellasRequeridas: 2,
    columnas: 4,
    filas: 4,
    inicio: { x: 0, y: 3, dir: 0 },
    meta: { x: 3, y: 0 },
    obstaculos: [],
    optimo: 7,
    maxBloques: 10
  },
  {
    id: 'depura-el-puente',
    titulo: 'Depura al robot',
    pilar: 'Descomposición',
    tipo: 'depurar',
    descripcion: 'Este programa tiene un error y hace que el robot choque. Encuentra y corrige el bloque equivocado.',
    pista: 'Después de subir una casilla, el robot debe girar a la derecha (no a la izquierda) para ir hacia la bandera.',
    estrellasRequeridas: 2,
    columnas: 5,
    filas: 4,
    inicio: { x: 0, y: 2, dir: 0 },
    meta: { x: 4, y: 1 },
    obstaculos: [{ x: 2, y: 2 }],
    optimo: 7,
    maxBloques: 10,
    programaInicial: [
      bloqueSimple('avanzar'),
      bloqueSimple('izquierda'),
      bloqueSimple('avanzar'),
      bloqueSimple('izquierda'),
      bloqueSimple('avanzar'),
      bloqueSimple('avanzar'),
      bloqueSimple('avanzar')
    ]
  },
  {
    id: 'completa-el-patron',
    titulo: 'Completa el patrón',
    pilar: 'Patrones',
    tipo: 'patron',
    descripcion: 'Observa cómo se repiten las flechas y completa las dos casillas vacías.',
    pista: 'Agrupa los símbolos de tres en tres: se repite ⬆ ⬆ ➡.',
    estrellasRequeridas: 4,
    secuencia: ['⬆', '⬆', '➡', '⬆', '⬆', '➡', '⬆'],
    faltantes: 2,
    opciones: ['⬆', '➡', '⬇', '⬅'],
    solucion: ['⬆', '➡'],
    explicacion: 'El patrón repite el grupo ⬆ ⬆ ➡.'
  },
  {
    id: 'escalera-con-bucle',
    titulo: 'Escalera con bucle',
    pilar: 'Patrones',
    tipo: 'cuadricula',
    descripcion: '¡Sube la escalera! Usa un bloque Repetir para resolverlo en un solo bloque.',
    pista: 'Usa Repetir ×4 con la secuencia: Avanzar, Izquierda, Avanzar, Derecha.',
    estrellasRequeridas: 4,
    columnas: 5,
    filas: 5,
    inicio: { x: 0, y: 4, dir: 0 },
    meta: { x: 4, y: 0 },
    obstaculos: [{ x: 2, y: 4 }, { x: 3, y: 3 }, { x: 4, y: 2 }, { x: 0, y: 2 }],
    optimo: 1,
    maxBloques: 16,
    permiteRepetir: true
  },
  {
    id: 'rodea-el-arbol',
    titulo: 'Rodea el árbol',
    pilar: 'Abstracción',
    tipo: 'cuadricula',
    descripcion: 'Hay obstáculos. Puedes combinar Repetir y Si hay obstáculo para usar menos bloques.',
    pista: 'Avanza 1, si hay obstáculo gira a la izquierda, repite 2 avances, gira a la derecha, repite 2 avances, gira a la derecha, repite 2 avances, gira a la izquierda y avanza 1.',
    estrellasRequeridas: 6,
    columnas: 5,
    filas: 5,
    inicio: { x: 0, y: 4, dir: 0 },
    meta: { x: 4, y: 4 },
    obstaculos: [{ x: 2, y: 4 }, { x: 2, y: 3 }],
    optimo: 9,
    maxBloques: 14,
    permiteRepetir: true,
    permiteCondicional: true
  },
  {
    id: 'patrulla-espacial',
    titulo: 'Jefe: Patrulla espacial',
    pilar: 'Abstracción',
    tipo: 'cuadricula',
    descripcion: 'Reto final: combina Repetir y la condición Si hay obstáculo para llegar al portal en 5 bloques.',
    pista: 'Repetir ×3 [⬆], Si hay obstáculo → Izquierda, Repetir ×4 [⬆], Derecha, Avanzar.',
    estrellasRequeridas: 8,
    esJefe: true,
    columnas: 5,
    filas: 5,
    inicio: { x: 0, y: 4, dir: 0 },
    meta: { x: 4, y: 0 },
    obstaculos: [{ x: 4, y: 4 }, { x: 2, y: 2 }],
    optimo: 5,
    maxBloques: 12,
    permiteRepetir: true,
    permiteCondicional: true
  }
];
