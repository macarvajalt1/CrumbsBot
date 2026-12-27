export type ModoAcceso = 'varios' | 'unico';

export interface SesionDispositivo {
  id: string;
  uid: string;
  email: string | null;
  dispositivo: string;
  plataforma: string;
  ip: string;
  ciudad?: string;
  creada: number;
  ultimaActividad: number;
  activa: boolean;
}

export interface ConfigSeguridad {
  modoAcceso: ModoAcceso;
  modificado: number;
}

export interface ResultadoRegistroSesion {
  permitido: boolean;
  motivo?: string;
  alertaCorreo?: boolean;
}
