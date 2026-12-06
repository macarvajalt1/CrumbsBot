import { ChangeDetectorRef, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent, IonHeader, IonItem, IonLabel, IonList, IonNote, IonTitle, IonToolbar } from '@ionic/angular';

import { RetosService, type RetoConProgreso } from '../../core/services/retos.service';

@Component({
  selector: 'app-retos',
  standalone: true,
  host: { class: 'ion-page' },
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonItem, IonLabel, IonNote],
  template: `
    <ion-header>
      <ion-toolbar><ion-title>Retos</ion-title></ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-list>
        @for (r of retos(); track r.reto.id) {
          <ion-item [button]="r.desbloqueado" [disabled]="!r.desbloqueado" (click)="abrir(r)">
            <ion-label>
              <h2>{{ r.reto.titulo }}</h2>
              <p>{{ r.reto.pilar }}</p>
            </ion-label>
            <ion-note slot="end">
              @if (r.desbloqueado) { {{ estrellas(r.estrellas) }} } @else { 🔒 }
            </ion-note>
          </ion-item>
        }
      </ion-list>
    </ion-content>
  `
})
export class RetosPage {
  private readonly servicio = inject(RetosService);
  private readonly router = inject(Router);

  retos = signal<RetoConProgreso[]>([]);

  // se ejecuta cada vez que la pantalla aparece, así las estrellas se actualizan al volver de un reto
  async ionViewWillEnter(): Promise<void> {
    // primero se muestra la lista, y cuando SQLite responde se actualizan las estrellas
    this.retos.set(this.servicio.listarSinProgreso());
    this.retos.set(await this.servicio.listar());
  }

  estrellas(n: number): string {
    return '★'.repeat(n) + '☆'.repeat(3 - n);
  }

  abrir(r: RetoConProgreso): void {
    if (r.desbloqueado) void this.router.navigate(['/tabs/retos', r.reto.id]);
  }
}
