// datos generales de la app (como los datos de una empresa)
export interface AppInfo {
  nombre: string;
  lema: string;
  logo: string; // ruta o URL de la imagen
  contactoNombre: string;
  contactoCorreo: string;
}

// datos fijos de la app
export const APP_INFO_POR_DEFECTO: AppInfo = {
  nombre: 'CrumbsBot',
  lema: 'Aprende a pensar como un programador',
  logo: 'assets/logo.png',
  contactoNombre: 'Equipo CrumbsBot',
  contactoCorreo: 'crumbsbot.avisos@gmail.com'
};
