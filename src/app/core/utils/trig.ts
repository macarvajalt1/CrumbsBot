export const aRad = (grados: number) => (grados * Math.PI) / 180;

/** Punto a distancia r de (cx, cy), en la dirección "grados".
 *  0° = derecha, 90° = arriba. En SVG el eje Y crece hacia abajo, por eso se resta. */
export function punto(cx: number, cy: number, r: number, grados: number) {
  const a = aRad(grados);
  return { x: cx + r * Math.cos(a), y: cy - r * Math.sin(a) };
}

/** Para el tablero (lo usaremos con las migas): hacia dónde avanza el robot según su dirección. */
export function paso(direccionGrados: number) {
  const a = aRad(direccionGrados);
  return { dx: Math.round(Math.cos(a)), dy: -Math.round(Math.sin(a)) };
}