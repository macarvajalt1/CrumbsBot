import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { GamificacionService } from '../../core/services/gamificacion.service';
import { SKINS_TIENDA, type JuegoPerfil } from '../../core/models/juego-perfil';

@Component({
  selector: 'app-tienda', standalone: true, host: { class: 'ion-page' },
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonCard, IonCardHeader, IonCardTitle, IonCardContent, RouterLink],
  styles: [`
    .saldo { margin: 0 0 16px; padding: 22px; border-radius: 24px; color: #3b2600; text-align: center; background: linear-gradient(135deg,#ffd75e,#ffab2e); }
    ion-card { margin: 0; border-radius: 22px; border: 2px solid rgba(var(--ion-color-primary-rgb),.18); }
    .monedas { font-size: 2rem; font-weight: 800; }
    .catalogo { display: grid; grid-template-columns: repeat(auto-fit,minmax(145px,1fr)); gap: 10px; }
    .muestra { height: 96px; display:grid; place-items:center; font-size: 2.6rem; border-radius: 12px; margin-bottom: 8px; }
    .descripcion { min-height: 42px; color: var(--ion-color-medium); font-size: .9rem; }
    .precio { font-weight: 700; margin: 10px 0; }
    .aviso { text-align:center; }
  `],
  template: `
    <ion-header><ion-toolbar><ion-title>🛍️ Tienda de CrumbsBot</ion-title></ion-toolbar></ion-header>
    <ion-content class="ion-padding">
      <div class="saldo"><div>Tu saldo</div><div class="monedas">🪙 {{ perfil().monedas }} monedas</div><small>Completa retos para ganar 20 monedas y 50 XP.</small></div>
      <h2>Skins para tu robot</h2>
      <div class="catalogo">
        @for (skin of skins; track skin.id) {
          <ion-card>
            <ion-card-header><ion-card-title>{{ skin.emoji }} {{ skin.nombre }}</ion-card-title></ion-card-header>
            <ion-card-content>
              <div class="muestra" [style.background]="skin.cuerpo" [style.color]="skin.detalle">🤖</div>
              <p class="descripcion">{{ skin.descripcion }}</p>
              <p class="precio">{{ skin.precio === 0 ? 'Gratis' : '🪙 ' + skin.precio }}</p>
              @if (perfil().skinsDesbloqueadas.includes(skin.id)) {
                <ion-button expand="block" fill="outline" routerLink="/tabs/robot">Usar</ion-button>
              } @else {
                <ion-button expand="block" (click)="comprar(skin.id)" [disabled]="comprando() || perfil().monedas < skin.precio">{{ perfil().monedas < skin.precio ? 'Faltan ' + (skin.precio - perfil().monedas) : 'Comprar' }}</ion-button>
              }
            </ion-card-content>
          </ion-card>
        }
      </div>
      @if (mensaje()) { <p class="aviso">{{ mensaje() }}</p> }
      <ion-button expand="block" fill="outline" routerLink="/tabs/robot">Ir a personalizar mi robot</ion-button>
      <ion-button expand="block" fill="clear" routerLink="/tabs/perfil">Ver mi perfil</ion-button>
    </ion-content>
  `
})
export class TiendaPage {
  private readonly juego = inject(GamificacionService);
  readonly skins = SKINS_TIENDA;
  perfil = signal<JuegoPerfil>({ monedas: 0, experiencia: 0, retosCompletados: [], medallas: [], skinsDesbloqueadas: ['clasico'] });
  mensaje = signal('');
  comprando = signal(false);
  async ionViewWillEnter(): Promise<void> { this.perfil.set(await this.juego.cargar()); }
  async comprar(id: string): Promise<void> {
    this.comprando.set(true); this.mensaje.set('');
    try { const r = await this.juego.comprarSkin(id); this.perfil.set(r.perfil); this.mensaje.set(r.mensaje); }
    catch { this.mensaje.set('No se pudo completar la compra. Inténtalo nuevamente.'); }
    finally { this.comprando.set(false); }
  }
}
