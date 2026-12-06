export interface Punto {
  x: number;
  y: number;
}

export const aRad = (grados: number): number => (grados * Math.PI) / 180;

export function punto(cx: number, cy: number, r: number, grados: number): Punto {
  const a = aRad(grados);
  return { x: cx + r * Math.cos(a), y: cy - r * Math.sin(a) };
}

export function paso(direccionGrados: number): { dx: number; dy: number } {
  const a = aRad(direccionGrados);
  return { dx: Math.round(Math.cos(a)), dy: -Math.round(Math.sin(a)) };
}