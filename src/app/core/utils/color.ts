type Rgb = [number, number, number];

function hexARgb(hex: string): Rgb {
  const limpio = hex.replace('#', '');
  return [
    parseInt(limpio.slice(0, 2), 16),
    parseInt(limpio.slice(2, 4), 16),
    parseInt(limpio.slice(4, 6), 16)
  ];
}

// mezcla un color con otro: 0 = el color original, 1 = el otro color
function mezclar(a: Rgb, b: Rgb, cantidad: number): Rgb {
  return [
    Math.round(a[0] + (b[0] - a[0]) * cantidad),
    Math.round(a[1] + (b[1] - a[1]) * cantidad),
    Math.round(a[2] + (b[2] - a[2]) * cantidad)
  ];
}

const aTexto = (c: Rgb) => c.join(', ');
const aHex = (c: Rgb) => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');

// Ionic necesita 6 variables por cada color; aquí se calculan a partir de uno solo
export function variablesDeColor(hex: string, nombre = 'primary'): Record<string, string> {
  const rgb = hexARgb(hex);
  // brillo percibido: el ojo ve más el verde que el azul
  const brillo = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
  const contraste: Rgb = brillo > 0.6 ? [0, 0, 0] : [255, 255, 255];
  const base = `--ion-color-${nombre}`;

  return {
    [base]: hex,
    [`${base}-rgb`]: aTexto(rgb),
    [`${base}-contrast`]: aHex(contraste),
    [`${base}-contrast-rgb`]: aTexto(contraste),
    [`${base}-shade`]: aHex(mezclar(rgb, [0, 0, 0], 0.12)),
    [`${base}-tint`]: aHex(mezclar(rgb, [255, 255, 255], 0.1))
  };
}
