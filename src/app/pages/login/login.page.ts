import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonButton, IonContent, IonHeader, IonInput, IonItem, IonSpinner,
  IonText, IonTitle, IonToolbar
} from '@ionic/angular';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ReactiveFormsModule, IonHeader, IonToolbar, IonTitle, IonContent,
    IonItem, IonInput, IonButton, IonText, IonSpinner
  ],
  templateUrl: './login.page.html'
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly modoRegistro = signal(false);
  readonly cargando = signal(false);
  readonly mensaje = signal<string | null>(
    inject(ActivatedRoute).snapshot.queryParamMap.get('motivo') === 'expirada'
      ? 'Tu sesión expiró. Inicia sesión de nuevo.'
      : null
  );
  readonly esError = signal(false);

  readonly form = this.fb.nonNullable.group({
    correo: ['', [Validators.required, Validators.email]],
    clave: ['', [Validators.required, Validators.minLength(6)]]
  });

  alternarModo(): void {
    this.modoRegistro.update(v => !v);
    this.mensaje.set(null);
  }

  async enviar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { correo, clave } = this.form.getRawValue();
    this.cargando.set(true);
    this.mensaje.set(null);

    try {
      if (this.modoRegistro()) await this.auth.registrar(correo, clave);
      else await this.auth.iniciarSesion(correo, clave);

      await this.router.navigateByUrl('/robot', { replaceUrl: true });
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
