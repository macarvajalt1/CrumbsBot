// datos generales de la app (como los datos de una empresa)
export interface AppInfo {
  nombre: string;
  lema: string;
  logo: string; // ruta o URL de la imagen
  contactoNombre: string;
  contactoCorreo: string;
  contactoTelefono: string;
}

// datos de demostración; se cambian desde la pantalla "Acerca de"
export const APP_INFO_POR_DEFECTO: AppInfo = {
  nombre: 'CrumbsBot',
  lema: 'Aprende a pensar como un programador',
  logo: 'assets/logo.png',
  contactoNombre: 'Equipo CrumbsBot',
  contactoCorreo: 'crumbsbot@ejemplo.com',
  contactoTelefono: '0999999999'
};
