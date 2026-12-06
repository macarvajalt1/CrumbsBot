// si la promesa no responde en `ms` milisegundos, se corta con un error
export function conTiempo<T>(promesa: Promise<T>, ms = 5000): Promise<T> {
  return Promise.race([
    promesa,
    new Promise<never>((_, rechazar) => setTimeout(() => rechazar(new Error('tiempo')), ms))
  ]);
}
