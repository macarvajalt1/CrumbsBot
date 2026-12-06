export type ModoTema = 'sistema' | 'claro' | 'oscuro';
export type FuenteTema = 'sistema' | 'divertida' | 'serif' | 'maquina';

// todo el aspecto de la app vive en este objeto, igual que RobotConfig
export interface TemaConfig {
  colorPrincipal: string; // color en formato #rrggbb
  modo: ModoTema;
  fuente: FuenteTema;
  tamano: number; // tamaño base de la letra, en px
  modificado?: number; // para saber cuál copia es más reciente
}

export const TEMA_POR_DEFECTO: TemaConfig = {
  colorPrincipal: '#3880ff',
  modo: 'sistema',
  fuente: 'sistema',
  tamano: 16
};

export const TAMANO_MIN = 14;
export const TAMANO_MAX = 22;

// se usan fuentes que ya trae el dispositivo, así funcionan sin conexión
export const FUENTES: Record<FuenteTema, { nombre: string; css: string }> = {
  sistema: { nombre: 'Sistema', css: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
  divertida: { nombre: 'Divertida', css: '"Comic Sans MS", "Chalkboard SE", casual, cursive, sans-serif' },
  serif: { nombre: 'Con serifa', css: 'Georgia, "Times New Roman", serif' },
  maquina: { nombre: 'Máquina', css: '"Courier New", Courier, monospace' }
};

export const COLORES = [
  { nombre: 'Azul', hex: '#3880ff' },
  { nombre: 'Verde', hex: '#1f9d55' },
  { nombre: 'Morado', hex: '#7044ff' },
  { nombre: 'Naranja', hex: '#f97316' },
  { nombre: 'Rosa', hex: '#e91e63' },
  { nombre: 'Turquesa', hex: '#0d9488' }
];
