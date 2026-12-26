import {
  RETOS,
  bloqueRepetir,
  bloqueSi,
  bloqueSimple,
  type RetoOrdenar,
  type RetoPatron,
  type RetoTablero
} from '../models/reto';

import {
  calcularEstrellas,
  simular,
  simularBloques,
  verificarOrden,
  verificarPatron
} from './simulador';

const buscar = <T>(id: string): T => {
  const r = RETOS.find(x => x.id === id);
  if (!r) throw new Error(`Reto no encontrado: ${id}`);
  return r as T;
};

describe('simulador y retos de Steven', () => {
  it('resuelve primer-paso con 3 bloques simples', () => {
    const reto = buscar<RetoTablero>('primer-paso');
    const res = simular(reto, ['avanzar', 'avanzar', 'avanzar']);
    expect(res.resultado).toBe('meta');
    expect(calcularEstrellas(3, reto.optimo)).toBe(3);
  });

  it('resuelve la-esquina con 7 bloques', () => {
    const reto = buscar<RetoTablero>('la-esquina');
    const res = simular(reto, [
      'avanzar', 'avanzar', 'avanzar', 'izquierda', 'avanzar', 'avanzar', 'avanzar'
    ]);
    expect(res.resultado).toBe('meta');
    expect(calcularEstrellas(7, reto.optimo)).toBe(3);
  });

  it('depura-el-puente falla inicialmente y funciona al corregir el giro', () => {
    const reto = buscar<RetoTablero>('depura-el-puente');
    const inicial = reto.programaInicial ?? [];
    expect(simularBloques(reto, inicial).resultado).toBe('choque');

    const corregido = inicial.map((b, i) => (i === 3 ? bloqueSimple('derecha') : b));
    const res = simularBloques(reto, corregido);
    expect(res.resultado).toBe('meta');
    expect(calcularEstrellas(corregido.length, reto.optimo)).toBe(3);
  });

  it('resuelve escalera-con-bucle usando un solo bloque repetir', () => {
    const reto = buscar<RetoTablero>('escalera-con-bucle');
    const programa = [bloqueRepetir(4, ['avanzar', 'izquierda', 'avanzar', 'derecha'])];
    const res = simularBloques(reto, programa);
    expect(res.resultado).toBe('meta');
    expect(res.estados[res.estados.length - 1].indiceBloque).toBe(0);
    expect(calcularEstrellas(programa.length, reto.optimo)).toBe(3);
  });

  it('resuelve rodea-el-arbol con repetir y condicional si', () => {
    const reto = buscar<RetoTablero>('rodea-el-arbol');
    const programa = [
      bloqueSimple('avanzar'),
      bloqueSi('hay-obstaculo', 'izquierda'),
      bloqueRepetir(2, ['avanzar']),
      bloqueSimple('derecha'),
      bloqueRepetir(2, ['avanzar']),
      bloqueSimple('derecha'),
      bloqueRepetir(2, ['avanzar']),
      bloqueSimple('izquierda'),
      bloqueSimple('avanzar')
    ];
    const res = simularBloques(reto, programa);
    expect(res.resultado).toBe('meta');
    expect(calcularEstrellas(programa.length, reto.optimo)).toBe(3);
  });

  it('resuelve jefe patrulla-espacial con repetir y si hay-obstaculo en 5 bloques', () => {
    const reto = buscar<RetoTablero>('patrulla-espacial');
    const programa = [
      bloqueRepetir(3, ['avanzar']),
      bloqueSi('hay-obstaculo', 'izquierda'),
      bloqueRepetir(4, ['avanzar']),
      bloqueSimple('derecha'),
      bloqueSimple('avanzar')
    ];
    const res = simularBloques(reto, programa);
    expect(res.resultado).toBe('meta');
    expect(calcularEstrellas(programa.length, reto.optimo)).toBe(3);
  });

  it('evalúa correctamente la condición camino-libre', () => {
    const reto = buscar<RetoTablero>('primer-paso');
    const res = simularBloques(reto, [
      bloqueSi('camino-libre', 'avanzar'),
      bloqueSi('hay-obstaculo', 'izquierda')
    ]);
    expect(res.estados[res.estados.length - 1]).toMatchObject({ x: 1, y: 3, dir: 0 });
  });

  it('valida ordena-la-ruta', () => {
    const reto = buscar<RetoOrdenar>('ordena-la-ruta');
    const correcto = reto.pasosCorrectos.map(p => p.id);
    const inicial = reto.pasosIniciales.map(p => p.id);
    expect(verificarOrden(inicial, correcto).correcto).toBe(false);
    expect(verificarOrden(correcto, correcto)).toEqual({ correcto: true, aciertos: 4 });
  });

  it('valida completa-el-patron', () => {
    const reto = buscar<RetoPatron>('completa-el-patron');
    expect(verificarPatron(['⬆', '➡'], reto.solucion)).toBe(true);
    expect(verificarPatron(['➡', '⬆'], reto.solucion)).toBe(false);
    expect(verificarPatron(['⬆'], reto.solucion)).toBe(false);
  });
});
