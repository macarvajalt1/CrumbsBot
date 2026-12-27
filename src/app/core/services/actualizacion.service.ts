import { Injectable, inject } from '@angular/core';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { AlertController } from '@ionic/angular';

const URL_VERSION = 'https://crumbs-bot.vercel.app/assets/version.json';

interface VersionPublicada {
  versionCode: number;
  versionName: string;
  apkUrl: string;
  mensaje: string;
}

// avisa en el APK cuando hay una versión más nueva publicada
@Injectable({ providedIn: 'root' })
export class ActualizacionService {
  private readonly alertas = inject(AlertController);

  async revisar(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;

    try {
      const resp = await fetch(URL_VERSION, { cache: 'no-store' });
      if (!resp.ok) return;
      const nueva = (await resp.json()) as VersionPublicada;
      const instalada = Number((await App.getInfo()).build);
      if (!(nueva.versionCode > instalada)) return;

      const alerta = await this.alertas.create({
        cssClass: 'alerta-actualizacion',
        header: '🚀 ¡Nueva versión!',
        subHeader: `CrumbsBot ${nueva.versionName}`,
        message: nueva.mensaje,
        buttons: [
          { text: 'Más tarde', role: 'cancel' },
          {
            text: 'Descargar',
            handler: () => {
              // se abre en el navegador del celular, que descarga el APK
              window.open(nueva.apkUrl, '_blank');
            }
          }
        ]
      });
      await alerta.present();
    } catch (error) {
      // sin internet la app abre normalmente
      console.warn('[actualizacion] no se pudo revisar:', error);
    }
  }
}
