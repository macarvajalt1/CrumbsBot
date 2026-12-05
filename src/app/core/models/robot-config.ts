export type Accesorio = 'ninguno' | 'gorra' | 'lentes' | 'capa';

export interface RobotConfig {
  colorCuerpo: string;
  colorDetalle: string;
  tamanoOjos: number;
  largoAntena: number;
  anguloAntena: number;   // grados (90 = vertical)
  accesorio: Accesorio;
  modificado?: number;    // para sincronizar con Firebase más adelante
}

export const ROBOT_POR_DEFECTO: RobotConfig = {
  colorCuerpo: '#d9a066',   // tono pan tostado
  colorDetalle: '#7a4a21',
  tamanoOjos: 12,
  largoAntena: 30,
  anguloAntena: 90,
  accesorio: 'ninguno'
};