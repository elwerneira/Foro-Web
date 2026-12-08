import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ForoStore } from '../foro-store';
import { claveSegura, correo, texto } from '../validaciones';
@Component({
  imports: [ReactiveFormsModule, RouterLink],
  template: `<a class="back-link" routerLink="/">← Volver al foro</a>
    <div class="row g-4">
      <aside class="col-12 col-md-4">
        <div class="panel profile-summary">
          <span class="avatar large">{{
            store.actual()?.nombre?.charAt(0)
          }}</span>
          <h1>{{ store.actual()?.nombre }}</h1>
          <span class="tag green">{{
            store.actual()?.rol === 'ADMIN'
              ? 'Administrador'
              : 'Miembro de la comunidad'
          }}</span>
        </div>
      </aside>
      <section class="col-12 col-md-8">
        <div class="panel form-panel">
          <span class="eyebrow">TU ESPACIO</span>
          <h2>Editar mi perfil</h2>
          @if (error()) {
            <p role="alert" class="alert alert-danger">{{ error() }}</p>
          }
          @if (mensaje()) {
            <p role="status" class="alert alert-success">{{ mensaje() }}</p>
          }
          <form [formGroup]="form" (ngSubmit)="guardar()" novalidate>
            <label for="nombre">Nombre</label
            ><input
              id="nombre"
              class="form-control"
              formControlName="nombre"
              maxlength="80"
              autocomplete="name"
            /><label for="correo">Correo electrónico</label
            ><input
              id="correo"
              class="form-control"
              type="email"
              formControlName="correo"
              maxlength="150"
              autocomplete="email"
            /><label for="clave">Nueva contraseña (opcional)</label
            ><input
              id="clave"
              class="form-control"
              type="password"
              formControlName="clave"
              maxlength="64"
              autocomplete="new-password"
            />
            <p class="form-hint">
              Déjala vacía para conservarla. Si la cambias: 10 a 64 caracteres,
              mayúscula, minúscula, número y símbolo, sin espacios.
            </p>
            @if (form.invalid && form.touched) {
              <p class="field-error">
                Revisa el nombre (2–80), el correo y la contraseña.
              </p>
            }
            <button class="btn btn-dark" type="submit">Guardar cambios</button>
          </form>
        </div>
        @if (store.actual()?.rol !== 'ADMIN') {
          <div class="panel mt-4">
            <h3>Eliminar mi cuenta</h3>
            <p>Solo puedes eliminarla si no tienes temas publicados.</p>
            @if (confirmar()) {
              <p>¿Confirmas la eliminación de tu cuenta?</p>
              <button class="btn btn-danger me-2" (click)="eliminar()">
                Sí, eliminar cuenta</button
              ><button
                class="btn btn-outline-secondary"
                (click)="confirmar.set(false)"
              >
                Cancelar
              </button>
            } @else {
              <button
                class="btn btn-outline-danger"
                (click)="confirmar.set(true)"
              >
                Eliminar cuenta
              </button>
            }
          </div>
        }
      </section>
    </div>`,
})
export class PerfilPage {
  readonly store = inject(ForoStore);
  private fb = inject(FormBuilder);
  private router = inject(Router);
  readonly error = signal('');
  readonly mensaje = signal('');
  readonly confirmar = signal(false);
  readonly form = this.fb.nonNullable.group({
    nombre: [this.store.actual()!.nombre, texto(2, 80)],
    correo: [this.store.actual()!.correo, correo],
    clave: ['', (c: AbstractControl) => (c.value ? claveSegura(c) : null)],
  });
  async guardar() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    try {
      const v = this.form.getRawValue();
      await this.store.guardarPerfil(v.nombre, v.correo, v.clave);
      this.form.controls.clave.reset();
      this.error.set('');
      this.mensaje.set('Tu perfil se actualizó.');
    } catch (e) {
      this.error.set((e as Error).message);
    }
  }
  async eliminar() {
    try {
      await this.store.eliminarCuenta();
      void this.router.navigateByUrl('/');
    } catch (e) {
      this.error.set((e as Error).message);
      this.confirmar.set(false);
    }
  }
}
