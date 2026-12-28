import { Component, inject, signal } from '@angular/core';
import {
  IonButton, IonContent, IonHeader, IonItem, IonLabel, IonList, IonRange,
  IonSegment, IonSegmentButton, IonTitle, IonToolbar
} from '@ionic/angular';

import { RobotAvatarComponent } from '../../components/robot-avatar/robot-avatar.component';
import { ROBOT_POR_DEFECTO, type Accesorio, type RobotConfig } from '../../core/models/robot-config';
import { SKINS_TIENDA, type SkinTienda } from '../../core/models/juego-perfil';
import { RobotService } from '../../core/services/robot.service';
import { RetosService } from '../../core/services/retos.service';
import { GamificacionService } from '../../core/services/gamificacion.service';

@Component({
  selector: 'app-robot',
  standalone: true,
  host: { class: 'ion-page' },
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonItem, IonLabel, IonList,
    IonRange, IonSegment, IonSegmentButton, RobotAvatarComponent],
  templateUrl: './robot.page.html',
  styles: [`
    .escenario { padding: 8px; border-radius: 28px; background: radial-gradient(circle at 50% 35%, rgba(var(--ion-color-primary-rgb),.28), rgba(var(--ion-color-primary-rgb),.08)); }
    app-robot-avatar { max-width: 190px; margin: 0 auto; }
    .saldo { text-align: right; font-weight: 800; padding: 4px 10px; }
    ion-segment { margin: 14px 0; }
    .catalogo { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
    .skin { padding: 12px; border-radius: 20px; text-align: center; border: 2px solid rgba(var(--ion-color-primary-rgb),.2); }
    .skin.puesta { border: 3px solid var(--ion-color-primary); }
    .muestra { width: 58px; height: 58px; margin: 0 auto 6px; border-radius: 50%; display: grid; place-items: center; font-size: 1.7rem; border: 6px solid; }
    .accesorios { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; margin: 8px 0; }
    .accesorios ion-button { margin: 0; text-transform: capitalize; }
    input[type=color] { width: 56px; height: 36px; border: 0; background: none; }
    .aviso { text-align: center; font-weight: 600; }
  `]
})
export class RobotPage {
  private readonly robots = inject(RobotService);
  private readonly juego = inject(GamificacionService);

  private readonly retos = inject(RetosService);
  private pendiente: ReturnType<typeof setTimeout> | null = null;
  readonly capaLibre = signal(false);
  readonly skins = SKINS_TIENDA;
  readonly accesorios: Accesorio[] = ['ninguno', 'gorra', 'lentes', 'capa'];
  readonly config = signal<RobotConfig>({ ...ROBOT_POR_DEFECTO });
  readonly monedas = signal(0);
  readonly mias = signal<string[]>(['clasico']);
  readonly vista = signal<'estilos' | 'editar'>('estilos');
  readonly aviso = signal('');
  readonly ocupado = signal(false);

  async ionViewWillEnter(): Promise<void> {
    this.aviso.set('');
    this.config.set(await this.robots.cargar());
    const perfil = await this.juego.cargar();
    this.monedas.set(perfil.monedas);
    this.mias.set(perfil.skinsDesbloqueadas);
    const bosque = (await this.retos.listar()).filter(r => r.reto.pilar === 'Descomposición');
    this.capaLibre.set(bosque.every(r => r.estrellas > 0));
  }

  // guarda lo pendiente al salir de la pantalla
  ionViewWillLeave(): void {
    if (this.pendiente) void this.guardar();
  }

  cambiar(parcial: Partial<RobotConfig>): void {
    this.config.update(c => ({ ...c, ...parcial }));
    this.aviso.set('');
    // espera a que se deje de mover el control antes de guardar
    if (this.pendiente) clearTimeout(this.pendiente);
    this.pendiente = setTimeout(() => void this.guardar(), 700);
  }

  puesta(s: SkinTienda): boolean {
    return this.config().colorCuerpo === s.cuerpo && this.config().colorDetalle === s.detalle;
  }

  // un solo botón por estilo: compra si hace falta y lo deja puesto y guardado
  async elegir(s: SkinTienda): Promise<void> {
    this.ocupado.set(true);
    try {
      if (!this.mias().includes(s.id)) {
        const r = await this.juego.comprarSkin(s.id);
        this.monedas.set(r.perfil.monedas);
        this.mias.set(r.perfil.skinsDesbloqueadas);
        if (!r.ok) { this.aviso.set(r.mensaje); return; }
      }
      this.cambiar({ colorCuerpo: s.cuerpo, colorDetalle: s.detalle });
      await this.guardar();
    } catch {
      this.aviso.set('No se pudo completar. Inténtalo otra vez.');
    } finally {
      this.ocupado.set(false);
    }
  }

  async guardar(): Promise<void> {
    if (this.pendiente) clearTimeout(this.pendiente);
    this.pendiente = null;
    const enNube = await this.robots.guardar(this.config());
    this.aviso.set(enNube ? '¡Listo! Robot guardado.' : 'Guardado solo en este dispositivo.');
  }
}
