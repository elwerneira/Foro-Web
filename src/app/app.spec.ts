import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { configurar, esperar } from '../testing/api-falsa';
import { App } from './app';
import { appConfig } from './app.config';

describe('Aplicación', () => {
  it('muestra navegación según el rol y permite salir', async () => {
    const { api, store } = configurar();
    api.fallo = { ruta: 'categorias', status: 0 };
    const fixture = TestBed.createComponent(App);
    const ver = async () => {
      await esperar();
      fixture.detectChanges();
      return fixture.nativeElement.textContent as string;
    };
    expect(await ver()).toContain('Crear cuenta');
    expect(await ver()).toContain('No se pudo conectar');
    (
      fixture.nativeElement.querySelector('.alert button') as HTMLButtonElement
    ).click();
    expect(await ver()).not.toContain('Administrar');
    api.rol = 'ADMIN';
    await store.login('admin@foro.cl', 'x');
    expect(await ver()).toContain('Administrar');
    (
      fixture.nativeElement.querySelector('nav button') as HTMLButtonElement
    ).click();
    expect(await ver()).toContain('Crear cuenta');
    expect(TestBed.inject(Router).url).toBe('/');
  });
  it('registra el router y el cliente HTTP', () => {
    expect(appConfig.providers.length).toBe(2);
  });
});
