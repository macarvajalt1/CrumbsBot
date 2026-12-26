import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonButton, IonContent, IonIcon, IonInput, IonItem, IonSpinner, IonText
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { eyeOffOutline, eyeOutline } from 'ionicons/icons';

import { RobotMiniComponent } from '../../components/robot-mini/robot-mini.component';
import {
  ROBOT_POR_DEFECTO,
  type Accesorio,
  type RobotConfig
} from '../../core/models/robot-config';
import { AuthService } from '../../core/services/auth.service';
import { RobotService } from '../../core/services/robot.service';

interface OpcionColor {
  nombre: string;
  cuerpo: string;
  detalle: string;
}

const COLORES_ROBOT: OpcionColor[] = [
  { nombre: 'Tostado', cuerpo: '#d9a066', detalle: '#7a4a21' },
  { nombre: 'Celeste', cuerpo: '#58b4e3', detalle: '#1f648a' },
  { nombre: 'Menta', cuerpo: '#52c7a5', detalle: '#1e6e58' },
  { nombre: 'Coral', cuerpo: '#f28482', detalle: '#9b3d3b' },
  { nombre: 'Lavanda', cuerpo: '#a78bfa', detalle: '#5b3fa8' },
  { nombre: 'Dorado', cuerpo: '#f4c95d', detalle: '#9a7416' }
];

const ACCESORIOS_INICIALES: { id: Accesorio; texto: string }[] = [
  { id: 'ninguno', texto: 'Sin accesorio' },
  { id: 'gorra', texto: '🧢 Gorra' },
  { id: 'lentes', texto: '🕶️ Lentes' },
  { id: 'capa', texto: '🦸 Capa' }
];

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ReactiveFormsModule, IonContent, IonItem, IonInput, IonButton,
    IonText, IonSpinner, IonIcon, RobotMiniComponent
  ],
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss'
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly robots = inject(RobotService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly colores = COLORES_ROBOT;
  readonly accesorios = ACCESORIOS_INICIALES;

  readonly modoRegistro = signal(false);
  readonly pasoRegistro = signal<1 | 2>(1);
  readonly verClave = signal(false);
  readonly escribiendoClave = signal(false);
  readonly exito = signal(false);
  readonly cargando = signal(false);
  readonly claveTexto = signal('');
  readonly robotElegido = signal<RobotConfig>({ ...ROBOT_POR_DEFECTO });

  readonly mensaje = signal<string | null>(this.leerMensajeInicial());
  readonly esError = signal(false);

  private leerMensajeInicial(): string | null {
    const motivo = inject(ActivatedRoute).snapshot.queryParamMap.get('motivo');
    if (motivo === 'expirada') return 'Tu sesión expiró. Inicia sesión de nuevo.';
    if (motivo === 'cerrada') return 'Tu sesión fue cerrada desde otro dispositivo.';
    return null;
  }

  readonly form = this.fb.nonNullable.group({
    correo: ['', [Validators.required, Validators.email]],
    clave: ['', [Validators.required, Validators.minLength(6)]],
    confirmar: [''],
    nombre: ['']
  });

  readonly fortaleza = computed<{ nivel: number; texto: string; clase: string }>(() => {
    const c = this.claveTexto();
    if (!c) return { nivel: 0, texto: '', clase: '' };
    let puntos = 0;
    if (c.length >= 6) puntos++;
    if (c.length >= 10) puntos++;
    if (/[A-Z]/.test(c) && /\d/.test(c)) puntos++;
    if (/[^A-Za-z0-9]/.test(c)) puntos++;

    if (puntos <= 1) return { nivel: 33, texto: 'Débil', clase: 'debil' };
    if (puntos <= 2) return { nivel: 66, texto: 'Media', clase: 'media' };
    return { nivel: 100, texto: 'Fuerte', clase: 'fuerte' };
  });

  readonly saludoRobot = computed(() => {
    if (this.exito()) return '¡Genial! Entrando a CrumbsBot...';
    if (this.escribiendoClave() && !this.verClave()) return '¡Prometo no mirar tu contraseña!';
    if (this.modoRegistro() && this.pasoRegistro() === 2) {
      const nombre = this.form.controls.nombre.value.trim();
      return nombre
        ? `¡Mucho gusto, ${nombre}! Elige cómo me veré.`
        : '¡Dime cómo te llamas y personaliza tu robot!';
    }
    if (this.modoRegistro()) return 'Paso 1 de 2: crea tu correo y una clave segura.';
    return '¡Hola, soy CrumbsBot! ¿Me ayudas a llegar a la meta?';
  });

  constructor() {
    addIcons({ eyeOutline, eyeOffOutline });
    this.form.controls.clave.valueChanges.subscribe(v => this.claveTexto.set(v));
  }

  alternarModo(): void {
    this.modoRegistro.update(v => !v);
    this.pasoRegistro.set(1);
    this.verClave.set(false);
    this.mensaje.set(null);
  }

  alternarVerClave(): void {
    this.verClave.update(v => !v);
  }

  irAPaso2(): void {
    const { correo, clave, confirmar } = this.form.controls;
    correo.markAsTouched();
    clave.markAsTouched();

    if (correo.invalid || clave.invalid) {
      this.mostrar('Revisa tu correo y una contraseña de al menos 6 caracteres.', true);
      return;
    }
    if (clave.value !== confirmar.value) {
      this.mostrar('Las contraseñas no coinciden.', true);
      return;
    }
    this.mensaje.set(null);
    this.pasoRegistro.set(2);
  }

  volverAPaso1(): void {
    this.pasoRegistro.set(1);
    this.mensaje.set(null);
  }

  elegirColor(opcion: OpcionColor): void {
    this.robotElegido.update(r => ({
      ...r,
      colorCuerpo: opcion.cuerpo,
      colorDetalle: opcion.detalle
    }));
  }

  elegirAccesorio(accesorio: Accesorio): void {
    this.robotElegido.update(r => ({ ...r, accesorio }));
  }

  async enviar(): Promise<void> {
    if (this.modoRegistro() && this.pasoRegistro() === 1) {
      this.irAPaso2();
      return;
    }

    const { correo, clave, nombre } = this.form.getRawValue();
    if (this.modoRegistro() && nombre.trim().length < 2) {
      this.form.controls.nombre.markAsTouched();
      this.mostrar('Escribe tu nombre (mínimo 2 letras).', true);
      return;
    }
    if (this.form.controls.correo.invalid || this.form.controls.clave.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.cargando.set(true);
    this.mensaje.set(null);

    try {
      if (this.modoRegistro()) {
        await this.auth.registrar(correo, clave, nombre);
        await this.robots.guardar(this.robotElegido());
      } else {
        await this.auth.iniciarSesion(correo, clave);
      }
      this.exito.set(true);
      this.escribiendoClave.set(false);
      await new Promise(r => setTimeout(r, 350));
      await this.router.navigateByUrl(
        this.modoRegistro() ? '/tabs/inicio' : '/tabs/robot',
        { replaceUrl: true }
      );
    } catch (e) {
      this.mostrar(this.auth.traducirError(e), true);
    } finally {
      this.cargando.set(false);
    }
  }

  async olvideMiClave(): Promise<void> {
    const correo = this.form.controls.correo;
    if (correo.invalid) {
      correo.markAsTouched();
      this.mostrar('Escribe tu correo para enviarte el enlace de recuperación.', true);
      return;
    }
    try {
      await this.auth.recuperarClave(correo.value);
      this.mostrar('Te enviamos un correo para restablecer tu contraseña.', false);
    } catch (e) {
      this.mostrar(this.auth.traducirError(e), true);
    }
  }

  private mostrar(texto: string, error: boolean): void {
    this.mensaje.set(texto);
    this.esError.set(error);
  }
}
