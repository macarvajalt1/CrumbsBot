export interface JuegoPerfil {
  monedas: number;
  experiencia: number;
  retosCompletados: string[];
  medallas: string[];
  skinsDesbloqueadas: string[];
}
export const PERFIL_JUEGO_INICIAL: JuegoPerfil = {
  monedas: 0, experiencia: 0, retosCompletados: [], medallas: [], skinsDesbloqueadas: ['clasico']
};
export interface SkinTienda {
  id: string; nombre: string; descripcion: string; precio: number;
  cuerpo: string; detalle: string; emoji: string;
}
export const SKINS_TIENDA: SkinTienda[] = [
  { id: 'clasico', nombre: 'Pan tostado', descripcion: 'El aspecto original de CrumbsBot.', precio: 0, cuerpo: '#d9a066', detalle: '#7a4a21', emoji: '🍞' },
  { id: 'oceano', nombre: 'Océano', descripcion: 'Colores frescos inspirados en el mar.', precio: 50, cuerpo: '#54b8d5', detalle: '#17617d', emoji: '🌊' },
  { id: 'bosque', nombre: 'Bosque', descripcion: 'Un robot con tonos de naturaleza.', precio: 75, cuerpo: '#75b875', detalle: '#285b36', emoji: '🌿' },
  { id: 'galaxia', nombre: 'Galaxia', descripcion: 'Un estilo espacial y brillante.', precio: 100, cuerpo: '#9b83d5', detalle: '#493477', emoji: '🚀' },
  { id: 'fuego', nombre: 'Fuego', descripcion: 'Colores cálidos para destacar.', precio: 125, cuerpo: '#ef805c', detalle: '#963d2d', emoji: '🔥' }
];
