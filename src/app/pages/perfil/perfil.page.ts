import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonItem, IonLabel, IonList, IonTitle, IonToolbar } from '@ionic/angular';
import { AuthService } from '../../core/services/auth.service';
import { GamificacionService } from '../../core/services/gamificacion.service';
import type { JuegoPerfil } from '../../core/models/juego-perfil';

@Component({
  selector: 'app-perfil', standalone: true, host: { class: 'ion-page' },
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonItem, IonLabel, IonList, RouterLink],
  styles: [`
    .cabecera { text-align:center; padding: 22px 14px; border-radius:18px; background:rgba(var(--ion-color-primary-rgb),.12); }
    .avatar { font-size:4rem; }
    .estadisticas { display:grid; grid-template-columns:repeat(2,1fr); gap:10px; margin:16px 0; }
    .dato { padding:16px 8px; border-radius:14px; text-align:center; background:var(--ion-card-background, var(--ion-item-background)); }
    .valor { display:block; font-size:1.5rem; font-weight:800; }
    .medalla { font-size:1.1rem; }
  `],
  template: `
    <ion-header><ion-toolbar><ion-title>Mi perfil</ion-title></ion-toolbar></ion-header>
    <ion-content class="ion-padding">
      <div class="cabecera"><div class="avatar">🤖</div><h2>{{ auth.usuario()?.nombre || 'Pequeño programador' }}</h2><p>{{ auth.usuario()?.email }}</p></div>
      <div class="estadisticas">
        <div class="dato"><span class="valor">⭐ {{ perfil().experiencia }}</span>XP acumulados</div>
        <div class="dato"><span class="valor">🪙 {{ perfil().monedas }}</span>Monedas</div>
        <div class="dato"><span class="valor">🧩 {{ perfil().retosCompletados.length }}</span>Retos completados</div>
        <div class="dato"><span class="valor">🏅 {{ perfil().medallas.length }}</span>Medallas</div>
      </div>
      <h2>Mis medallas</h2>
      @if (perfil().medallas.length) {
        <ion-list inset="true">
          @for (medalla of perfil().medallas; track medalla) {
            <ion-item><ion-label class="medalla">🏅 {{ nombreMedalla(medalla) }}</ion-label></ion-item>
          }
        </ion-list>
      } @else { <p>Aún no tienes medallas. ¡Completa tu primer reto para conseguir una!</p> }
      <ion-button expand="block" routerLink="/tabs/tienda">Visitar la tienda</ion-button>
      <ion-button expand="block" fill="outline" routerLink="/tabs/robot">Personalizar robot</ion-button>
    </ion-content>
  `
})
export class PerfilPage {
  auth = inject(AuthService);
  private readonly juego = inject(GamificacionService);
  perfil = signal<JuegoPerfil>({ monedas: 0, experiencia: 0, retosCompletados: [], medallas: [], skinsDesbloqueadas: ['clasico'] });
  async ionViewWillEnter(): Promise<void> { this.perfil.set(await this.juego.cargar()); }
  nombreMedalla(id: string): string { return id === 'primer-reto' ? 'Primer reto: completaste tu primera misión' : id === 'aprendiz' ? 'Aprendiz: acumulaste 200 XP' : id; }
}
