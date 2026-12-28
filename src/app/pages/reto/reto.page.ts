import { Component, Input, computed, inject, signal, type OnInit } from '@angular/core';
import {
  IonBackButton,
  IonBadge,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar
} from '@ionic/angular';

import { TableroCuadriculaComponent } from '../../components/tablero-cuadricula/tablero-cuadricula.component';
import {
  ETIQUETA_COMANDO,
  ETIQUETA_CONDICION,
  ETIQUETA_TIPO,
  bloqueRepetir,
  bloqueSi,
  bloqueSimple,
  esRetoTablero,
  etiquetaBloque,
  type Bloque,
  type Comando,
  type Condicion,
  type PasoAlgoritmo,
  type Reto,
  type RetoOrdenar,
  type RetoPatron,
  type RetoTablero
} from '../../core/models/reto';
import { RetosService } from '../../core/services/retos.service';
import { RobotService } from '../../core/services/robot.service';
import {
  calcularEstrellas,
  simularBloques,
  verificarOrden,
  verificarPatron,
  type Estado
} from '../../core/utils/simulador';

import { Router } from '@angular/router';
import { GamificacionService } from '../../core/services/gamificacion.service';

const esperar = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

@Component({
  selector: 'app-reto',
  standalone: true,
  host: { class: 'ion-page' },
  imports: [
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton,
    IonButton, IonBadge, IonSelect, IonSelectOption, TableroCuadriculaComponent
  ],
  styles: [`
    .velo { position: fixed; inset: 0; z-index: 1000; display: grid; place-items: center; padding: 20px; background: rgba(10,14,35,.72); overflow: hidden; }
    .premio { position: relative; width: min(360px,100%); padding: 24px 20px; border-radius: 28px; text-align: center; background: var(--ion-background-color,#fff); color: var(--ion-text-color); border-bottom: 8px solid var(--ion-color-primary); animation: salto .45s cubic-bezier(.2,1.5,.4,1); }
    .premio h2 { font-size: 1.6rem; font-weight: 800; margin: 4px 0; }
    .trofeo { font-size: 4rem; }
    .estrellas { font-size: 2.6rem; color: #f5b301; letter-spacing: 6px; }
    .ganancia { display: inline-block; margin: 8px 0 14px; padding: 8px 18px; border-radius: 99px; font-weight: 800; background: rgba(245,179,1,.2); }
    .confeti { position: absolute; top: -20px; width: 10px; height: 16px; animation: caer 2.4s linear infinite; }
    @keyframes salto { from { transform: scale(.5); opacity: 0; } }
    @keyframes caer { to { transform: translateY(105vh) rotate(720deg); } }
    @media (prefers-reduced-motion: reduce) { .premio { animation: none; } .confeti { display: none; } }
    :host { --bg1: rgba(var(--ion-color-primary-rgb), .1); --bg2: rgba(var(--ion-color-primary-rgb), .2); }
    .cabecera, .paleta, .fila, .cuerpo-loop, .programa, .secuencia, .opciones-patron, .paso-item { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    .cabecera, .paleta, .fila, .cuerpo-loop, .constructor { margin-bottom: 8px; }
    .programa, .resultado, .pista, .lista-pasos, .secuencia, .opciones-patron { margin: 12px 0; }
    .programa, .constructor, .resultado, .paso-item, .secuencia, .pista { padding: 10px; border-radius: 12px; background: var(--bg1); }
    .programa { min-height: 44px; padding: 8px; }
    .bloque, .chip-mini, .btn-icono { border: 0; border-radius: 10px; cursor: pointer; background: var(--bg2); color: var(--ion-text-color); }
    .bloque { padding: 6px 10px; border: 2px solid transparent; }
    .bloque.activo { border-color: var(--ion-color-primary); transform: scale(1.04); }
    .bloque.seleccionado { border-color: var(--ion-color-warning); }
    .paleta ion-button, .paso-texto { flex: 1; }
    .constructor-titulo { font-weight: 600; margin: 0 0 6px; font-size: .9rem; }
    .chip-mini { padding: 4px 8px; }
    .contador, .nota-debug { opacity: .75; font-size: .85rem; margin: 4px 0 0; }
    .contador { text-align: right; }
    .resultado { text-align: center; font-weight: 700; }
    .pista { border-left: 4px solid var(--ion-color-warning); background: rgba(var(--ion-color-warning-rgb), .12); }
    .lista-pasos { list-style: none; padding: 0; display: grid; gap: 8px; }
    .paso-item { flex-wrap: nowrap; gap: 8px; cursor: grab; }
    .paso-num { width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; background: var(--ion-color-primary); color: var(--ion-color-primary-contrast); font: 700 .8rem sans-serif; }
    .paso-controles { display: flex; gap: 4px; }
    .btn-icono { width: 32px; height: 32px; font-weight: 700; }
    .btn-icono:disabled { opacity: .35; }
    .secuencia, .opciones-patron { justify-content: center; gap: 8px; }
    .secuencia { padding: 16px; }
    .simbolo { min-width: 46px; height: 46px; border-radius: 12px; display: grid; place-items: center; font-size: 1.5rem; background: var(--ion-card-background, #fff); }
    button.simbolo.hueco { border: 2px dashed var(--ion-color-primary); cursor: pointer; color: var(--ion-text-color); }
  `],
  template: `
    @if (reto(); as r) {
      <ion-header>
        <ion-toolbar>
          <ion-buttons slot="start">
            <ion-back-button defaultHref="/tabs/retos"></ion-back-button>
          </ion-buttons>
          <ion-title>{{ r.titulo }}</ion-title>
        </ion-toolbar>
      </ion-header>

      @if (victoria(); as v) {
        <div class="velo" role="dialog" aria-modal="true" aria-labelledby="titulo-premio">
          @for (i of confeti; track i) {
            <span class="confeti" [style.left.%]="(i * 37) % 100" [style.animationDelay.ms]="(i * 130) % 2000" [style.background]="colores[i % 4]"></span>
          }
          <div class="premio">
            <div class="trofeo">🏆</div>
            <h2 id="titulo-premio">¡Reto completado!</h2>
            <div class="estrellas" [attr.aria-label]="v.estrellas + ' de 3 estrellas'">{{ '★★★'.slice(0, v.estrellas) }}{{ '☆☆☆'.slice(v.estrellas) }}</div>
            @if (v.extra) { <p>{{ v.extra }}</p> }
            <div class="ganancia">{{ v.ganadas > 0 ? '🪙 +' + v.ganadas + ' monedas' : 'Ya cobraste este reto' }} · Saldo: {{ v.saldo }}</div>
            @if (!v.guardado) { <p>No se pudo guardar el progreso.</p> }
            @if (v.siguiente) { <ion-button expand="block" (click)="irA('/tabs/retos/' + v.siguiente)">Siguiente reto</ion-button> }
            <ion-button expand="block" color="warning" (click)="irA('/tabs/tienda')">Ir a la tienda</ion-button>
            <ion-button expand="block" fill="clear" (click)="victoria.set(null)">Cerrar</ion-button>
          </div>
        </div>
      }

      <ion-content class="ion-padding">
        <div class="cabecera">
          <ion-badge color="primary">{{ r.pilar }}</ion-badge>
          <ion-badge color="secondary">{{ etiquetaTipo[r.tipo] }}</ion-badge>
          @if (r.esJefe) {
            <ion-badge color="warning">Jefe</ion-badge>
          }
        </div>

        <p>{{ r.descripcion }}</p>

        @if (retoTablero(); as rt) {
          <app-tablero-cuadricula
            [reto]="rt"
            [robot]="robots.actual()"
            [x]="estado().x"
            [y]="estado().y"
            [dir]="estado().dir"
            [choque]="estado().choque"
          ></app-tablero-cuadricula>

          <p class="contador">
            Bloques: {{ programa().length }} / {{ rt.maxBloques }} · Óptimo: {{ rt.optimo }}
          </p>

          @if (rt.tipo === 'depurar') {
            <p class="nota-debug">
              Toca un bloque para quitarlo o selecciónalo y reemplázalo con uno de la paleta.
            </p>
          }

          <div class="programa">
            @for (b of programa(); track $index) {
              <button
                type="button"
                class="bloque"
                [class.activo]="$index === pasoActual()"
                [class.seleccionado]="$index === bloqueSeleccionado()"
                [disabled]="ejecutando()"
                (click)="tocarBloque($index, rt.tipo)"
              >
                {{ mostrarBloque(b) }}
              </button>
            }
          </div>

          @if (rt.tipo === 'depurar' && bloqueSeleccionado() !== null) {
            <div class="constructor">
              <p class="constructor-titulo">
                Reemplazar bloque #{{ bloqueSeleccionado()! + 1 }} o eliminarlo:
              </p>
              <div class="paleta">
                @for (cmd of comandosBasicos; track cmd) {
                  <ion-button size="small" (click)="reemplazarSeleccionado(cmd)">
                    {{ etiquetaComando[cmd] }}
                  </ion-button>
                }
                <ion-button size="small" color="danger" fill="outline" (click)="quitarSeleccionado()">
                  Quitar
                </ion-button>
                <ion-button size="small" fill="clear" (click)="bloqueSeleccionado.set(null)">
                  Cancelar
                </ion-button>
              </div>
            </div>
          }

          <div class="paleta">
            @for (cmd of comandosBasicos; track cmd) {
              <ion-button [disabled]="ejecutando()" (click)="agregarSimple(cmd)">
                {{ etiquetaComando[cmd] }}
              </ion-button>
            }
          </div>

          @if (rt.permiteRepetir) {
            <div class="constructor">
              <p class="constructor-titulo">🔁 Bloque Repetir</p>
              <div class="fila">
                <span>Veces:</span>
                <ion-select
                  aria-label="Veces a repetir"
                  interface="popover"
                  [value]="loopVeces()"
                  (ionChange)="cambiarLoopVeces($event)"
                >
                  @for (n of [2, 3, 4, 5]; track n) {
                    <ion-select-option [value]="n">×{{ n }}</ion-select-option>
                  }
                </ion-select>
              </div>
              <div class="cuerpo-loop">
                @for (cmd of loopCuerpo(); track $index) {
                  <button
                    type="button"
                    class="chip-mini"
                    [attr.aria-label]="'Quitar ' + etiquetaComando[cmd]"
                    (click)="quitarDeLoop($index)"
                  >
                    {{ etiquetaComando[cmd] }} ×
                  </button>
                }
              </div>
              <div class="fila">
                @for (cmd of comandosBasicos; track cmd) {
                  <ion-button size="small" fill="outline" [disabled]="ejecutando()" (click)="agregarALoop(cmd)">
                    + {{ etiquetaComando[cmd].split(' ')[0] }}
                  </ion-button>
                }
                <ion-button
                  size="small"
                  [disabled]="ejecutando() || loopCuerpo().length === 0"
                  (click)="insertarLoop()"
                >
                  Añadir bucle
                </ion-button>
              </div>
            </div>
          }

          @if (rt.permiteCondicional) {
            <div class="constructor">
              <p class="constructor-titulo">🔀 Bloque Condicional (Si...)</p>
              <div class="fila">
                <span>Si:</span>
                <ion-select
                  aria-label="Condición"
                  interface="popover"
                  [value]="siCondicion()"
                  (ionChange)="cambiarSiCondicion($event)"
                >
                  @for (c of condiciones; track c) {
                    <ion-select-option [value]="c">{{ etiquetaCondicion[c] }}</ion-select-option>
                  }
                </ion-select>
                <span>→</span>
                <ion-select
                  aria-label="Acción si se cumple"
                  interface="popover"
                  [value]="siAccion()"
                  (ionChange)="cambiarSiAccion($event)"
                >
                  @for (cmd of comandosBasicos; track cmd) {
                    <ion-select-option [value]="cmd">{{ etiquetaComando[cmd] }}</ion-select-option>
                  }
                </ion-select>
                <ion-button size="small" [disabled]="ejecutando()" (click)="insertarSi()">
                  Añadir Si
                </ion-button>
              </div>
            </div>
          }

          <ion-button expand="block" [disabled]="ejecutando() || programa().length === 0" (click)="ejecutarTablero(rt)">
            ▶ Ejecutar
          </ion-button>
          <ion-button expand="block" fill="outline" [disabled]="ejecutando()" (click)="reiniciarPrograma(rt)">
            {{ rt.tipo === 'depurar' ? 'Restaurar programa inicial' : 'Borrar programa' }}
          </ion-button>
        }

        @if (retoOrdenar(); as ro) {
          <ul class="lista-pasos">
            @for (paso of pasosActuales(); track paso.id; let i = $index) {
              <li
                class="paso-item"
                draggable="true"
                (dragstart)="iniciarArrastre(i)"
                (dragover)="permitirSoltar($event)"
                (drop)="soltarEn(i)"
              >
                <span class="paso-num">{{ i + 1 }}</span>
                <span class="paso-texto">{{ paso.texto }}</span>
                <div class="paso-controles">
                  <button
                    type="button"
                    class="btn-icono"
                    [disabled]="i === 0"
                    [attr.aria-label]="'Subir paso ' + (i + 1)"
                    (click)="moverPaso(i, -1)"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    class="btn-icono"
                    [disabled]="i === pasosActuales().length - 1"
                    [attr.aria-label]="'Bajar paso ' + (i + 1)"
                    (click)="moverPaso(i, 1)"
                  >
                    ↓
                  </button>
                </div>
              </li>
            }
          </ul>

          <ion-button expand="block" (click)="comprobarOrden(ro)">
            ✓ Verificar orden
          </ion-button>
          <ion-button expand="block" fill="outline" (click)="reiniciarOrden(ro)">
            Reiniciar pasos
          </ion-button>
        }

        @if (retoPatron(); as rp) {
          <div class="secuencia">
            @for (s of rp.secuencia; track $index) {
              <div class="simbolo">{{ s }}</div>
            }
            @for (hueco of respuestaPatron(); track $index; let i = $index) {
              <button
                type="button"
                class="simbolo hueco"
                [attr.aria-label]="'Casilla faltante ' + (i + 1)"
                (click)="limpiarHueco(i)"
              >
                {{ hueco || '❓' }}
              </button>
            }
          </div>

          <div class="opciones-patron">
            @for (op of rp.opciones; track op) {
              <ion-button (click)="elegirSimbolo(op)">{{ op }}</ion-button>
            }
          </div>

          <ion-button
            expand="block"
            [disabled]="patronIncompleto()"
            (click)="comprobarPatron(rp)"
          >
            ✓ Comprobar patrón
          </ion-button>
          <ion-button expand="block" fill="outline" (click)="reiniciarPatron(rp)">
            Limpiar casillas
          </ion-button>
        }

        @if (mensaje()) {
          <p class="resultado">{{ mensaje() }}</p>
        }

        @if (mostrarPista()) {
          <div class="pista">
            <strong>🤖 Pista de CrumbsBot:</strong> {{ r.pista }}
          </div>
        } @else {
          <ion-button fill="clear" expand="block" size="small" (click)="mostrarPista.set(true)">
            💡 Ver pista
          </ion-button>
        }
      </ion-content>
    }
  `
})
export class RetoPage implements OnInit {
  // llega desde la ruta /tabs/retos/:id
  @Input() id = '';

  private readonly retosService = inject(RetosService);
  readonly robots = inject(RobotService);

  private readonly juego = inject(GamificacionService);
  private readonly router = inject(Router);
  readonly victoria = signal<{ estrellas: number; ganadas: number; saldo: number; guardado: boolean; extra: string; siguiente: string | null } | null>(null);
  readonly confeti = Array.from({ length: 30 }, (_, i) => i);
  readonly colores = ['#f5b301', '#ef476f', '#06d6a0', '#4cc9f0'];

  irA(ruta: string): void {
    this.victoria.set(null);
    void this.router.navigateByUrl(ruta);
  }

  readonly etiquetaComando = ETIQUETA_COMANDO;
  readonly etiquetaCondicion = ETIQUETA_CONDICION;
  readonly etiquetaTipo = ETIQUETA_TIPO;
  readonly comandosBasicos: Comando[] = ['avanzar', 'izquierda', 'derecha'];
  readonly condiciones: Condicion[] = ['hay-obstaculo', 'camino-libre'];

  readonly reto = signal<Reto | undefined>(undefined);
  readonly retoTablero = computed<RetoTablero | null>(() => {
    const r = this.reto();
    return r && esRetoTablero(r) ? r : null;
  });
  readonly retoOrdenar = computed<RetoOrdenar | null>(() => {
    const r = this.reto();
    return r?.tipo === 'ordenar' ? r : null;
  });
  readonly retoPatron = computed<RetoPatron | null>(() => {
    const r = this.reto();
    return r?.tipo === 'patron' ? r : null;
  });

  // estado de tablero (cuadrícula y depurar)
  readonly programa = signal<Bloque[]>([]);
  readonly estado = signal<Estado>({ x: 0, y: 0, dir: 0, choque: false, indiceBloque: -1 });
  readonly pasoActual = signal(-1);
  readonly bloqueSeleccionado = signal<number | null>(null);
  readonly ejecutando = signal(false);

  // constructor de Repetir y Si
  readonly loopVeces = signal(2);
  readonly loopCuerpo = signal<Comando[]>(['avanzar']);
  readonly siCondicion = signal<Condicion>('hay-obstaculo');
  readonly siAccion = signal<Comando>('izquierda');

  // estado de ordenar
  readonly pasosActuales = signal<PasoAlgoritmo[]>([]);
  private indiceArrastre: number | null = null;

  // estado de patrón
  readonly respuestaPatron = signal<string[]>([]);
  readonly patronIncompleto = computed(() => this.respuestaPatron().some(s => s === ''));

  // feedback y pistas
  readonly mensaje = signal('');
  readonly intentosFallidos = signal(0);
  readonly mostrarPista = signal(false);

  ngOnInit(): void {
    const encontrado = this.retosService.buscar(this.id);
    this.reto.set(encontrado);
    if (!encontrado) return;

    if (esRetoTablero(encontrado)) {
      this.reiniciarPrograma(encontrado);
    } else if (encontrado.tipo === 'ordenar') {
      this.reiniciarOrden(encontrado);
    } else {
      this.reiniciarPatron(encontrado);
    }
  }

  mostrarBloque(b: Bloque): string {
    return etiquetaBloque(b);
  }

  // --- Acciones de tablero ---
  agregarSimple(cmd: Comando): void {
    this.agregarBloque(bloqueSimple(cmd));
  }

  cambiarLoopVeces(ev: CustomEvent): void {
    this.loopVeces.set(Number(ev.detail.value));
  }

  agregarALoop(cmd: Comando): void {
    if (this.loopCuerpo().length >= 5) return;
    this.loopCuerpo.update(c => [...c, cmd]);
  }

  quitarDeLoop(i: number): void {
    this.loopCuerpo.update(c => c.filter((_, j) => j !== i));
  }

  insertarLoop(): void {
    if (this.loopCuerpo().length === 0) return;
    this.agregarBloque(bloqueRepetir(this.loopVeces(), this.loopCuerpo()));
  }

  cambiarSiCondicion(ev: CustomEvent): void {
    this.siCondicion.set(ev.detail.value as Condicion);
  }

  cambiarSiAccion(ev: CustomEvent): void {
    this.siAccion.set(ev.detail.value as Comando);
  }

  insertarSi(): void {
    this.agregarBloque(bloqueSi(this.siCondicion(), this.siAccion()));
  }

  private agregarBloque(bloque: Bloque): void {
    const rt = this.retoTablero();
    if (!rt || this.programa().length >= rt.maxBloques) return;
    this.programa.update(p => [...p, bloque]);
    this.mensaje.set('');
  }

  tocarBloque(i: number, tipo: 'cuadricula' | 'depurar'): void {
    if (tipo === 'depurar') {
      this.bloqueSeleccionado.set(this.bloqueSeleccionado() === i ? null : i);
      return;
    }
    this.programa.update(p => p.filter((_, j) => j !== i));
  }

  reemplazarSeleccionado(cmd: Comando): void {
    const i = this.bloqueSeleccionado();
    if (i === null) return;
    this.programa.update(p => p.map((b, j) => (j === i ? bloqueSimple(cmd) : b)));
    this.bloqueSeleccionado.set(null);
    this.mensaje.set('');
  }

  quitarSeleccionado(): void {
    const i = this.bloqueSeleccionado();
    if (i === null) return;
    this.programa.update(p => p.filter((_, j) => j !== i));
    this.bloqueSeleccionado.set(null);
  }

  reiniciarPrograma(rt: RetoTablero): void {
    this.programa.set(rt.programaInicial ? [...rt.programaInicial] : []);
    this.bloqueSeleccionado.set(null);
    this.mensaje.set('');
    this.reiniciarRobot(rt);
  }

  private reiniciarRobot(rt: RetoTablero): void {
    this.estado.set({ ...rt.inicio, choque: false, indiceBloque: -1 });
    this.pasoActual.set(-1);
  }

  async ejecutarTablero(rt: RetoTablero): Promise<void> {
    this.reiniciarRobot(rt);
    this.bloqueSeleccionado.set(null);
    this.mensaje.set('');
    this.ejecutando.set(true);

    // primero se calcula todo, luego se muestra paso a paso
    const { estados, resultado } = simularBloques(rt, this.programa());
    for (let i = 1; i < estados.length; i++) {
      await esperar(450);
      this.pasoActual.set(estados[i].indiceBloque);
      this.estado.set(estados[i]);
    }
    this.pasoActual.set(-1);

    if (resultado === 'meta') {
      const bloques = this.programa().length;
      const estrellas = calcularEstrellas(bloques, rt.optimo);
      await this.registrarExito(rt.id, bloques, estrellas);
    } else if (resultado === 'choque') {
      this.registrarFallo('¡Chocaste! Revisa tu programa e inténtalo otra vez.');
    } else {
      this.registrarFallo('El robot no llegó a la bandera. Revisa los pasos.');
    }
    this.ejecutando.set(false);
  }

  // --- Acciones de ordenar ---
  reiniciarOrden(ro: RetoOrdenar): void {
    this.pasosActuales.set([...ro.pasosIniciales]);
    this.mensaje.set('');
  }

  moverPaso(indice: number, direccion: -1 | 1): void {
    const destino = indice + direccion;
    const lista = [...this.pasosActuales()];
    if (destino < 0 || destino >= lista.length) return;
    [lista[indice], lista[destino]] = [lista[destino], lista[indice]];
    this.pasosActuales.set(lista);
    this.mensaje.set('');
  }

  iniciarArrastre(indice: number): void {
    this.indiceArrastre = indice;
  }

  permitirSoltar(ev: DragEvent): void {
    ev.preventDefault();
  }

  soltarEn(destino: number): void {
    if (this.indiceArrastre === null || this.indiceArrastre === destino) return;
    const lista = [...this.pasosActuales()];
    const [movido] = lista.splice(this.indiceArrastre, 1);
    lista.splice(destino, 0, movido);
    this.pasosActuales.set(lista);
    this.indiceArrastre = null;
    this.mensaje.set('');
  }

  async comprobarOrden(ro: RetoOrdenar): Promise<void> {
    const { correcto, aciertos } = verificarOrden(
      this.pasosActuales().map(p => p.id),
      ro.pasosCorrectos.map(p => p.id)
    );
    if (correcto) {
      const intentos = this.intentosFallidos() + 1;
      const estrellas = calcularEstrellas(intentos, 1);
      await this.registrarExito(ro.id, intentos, estrellas);
    } else {
      this.registrarFallo(
        `Tienes ${aciertos} de ${ro.pasosCorrectos.length} en el lugar correcto. ¡Sigue intentando!`
      );
    }
  }

  // --- Acciones de patrón ---
  reiniciarPatron(rp: RetoPatron): void {
    this.respuestaPatron.set(Array.from({ length: rp.faltantes }, () => ''));
    this.mensaje.set('');
  }

  elegirSimbolo(simbolo: string): void {
    const lista = [...this.respuestaPatron()];
    const libre = lista.indexOf('');
    if (libre === -1) return;
    lista[libre] = simbolo;
    this.respuestaPatron.set(lista);
    this.mensaje.set('');
  }

  limpiarHueco(indice: number): void {
    this.respuestaPatron.update(lista => lista.map((s, i) => (i === indice ? '' : s)));
  }

  async comprobarPatron(rp: RetoPatron): Promise<void> {
    if (verificarPatron(this.respuestaPatron(), rp.solucion)) {
      const intentos = this.intentosFallidos() + 1;
      const estrellas = calcularEstrellas(intentos, 1);
      await this.registrarExito(rp.id, intentos, estrellas, ` ${rp.explicacion}`);
    } else {
      this.registrarFallo('Ese patrón no coincide todavía. Observa los símbolos que se repiten.');
    }
  }

  private async registrarExito(
    retoId: string,
    pasos: number,
    estrellas: number,
    extra = ''
  ): Promise<void> {
    const saldo = async () => (await this.juego.cargar().catch(() => null))?.monedas ?? 0;
    const antes = await saldo();
    const guardado = await this.retosService.guardarResultado(retoId, pasos, estrellas);
    const despues = await saldo();
    const lista = await this.retosService.listar();
    const proximo = lista[lista.findIndex(r => r.reto.id === retoId) + 1];
    this.mensaje.set('¡Lo lograste!');
    this.victoria.set({
      estrellas, guardado, extra: extra.trim(), saldo: despues,
      ganadas: Math.max(0, despues - antes),
      siguiente: proximo?.desbloqueado ? proximo.reto.id : null
    });
  }

  private registrarFallo(texto: string): void {
    const fallos = this.intentosFallidos() + 1;
    this.intentosFallidos.set(fallos);
    this.mensaje.set(texto);
    if (fallos >= 3) this.mostrarPista.set(true);
  }
}
