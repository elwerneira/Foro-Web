import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { abrir, configurar } from '../../testing/api-falsa';

describe('Pantallas de acceso', () => {
  it('ingresa y navega al inicio', async () => {
    const { store } = configurar();
    const p = await abrir('/ingresar');
    await p.pulsar('Ingresar');
    expect(p.texto()).toContain('Ingresa tu contraseña');
    p.escribir('correo', 'ana@foro.cl');
    p.escribir('clave', 'AnaDemo2026!');
    await p.pulsar('Ingresar');
    expect(store.actual()?.nombre).toBe('Ana');
    expect(TestBed.inject(Router).url).toBe('/');
  });
  it('muestra el error del servidor al ingresar', async () => {
    const { api } = configurar();
    const p = await abrir('/ingresar');
    p.escribir('correo', 'ana@foro.cl');
    p.escribir('clave', 'mala');
    api.fallo = { ruta: 'login', status: 401 };
    await p.pulsar('Ingresar');
    expect(p.texto()).toContain('Correo o contraseña incorrectos.');
  });
  it('valida el registro y crea la cuenta', async () => {
    const { api } = configurar();
    const p = await abrir('/registro');
    await p.pulsar('Crear cuenta');
    expect(p.texto()).toContain('Usa entre 2 y 80 caracteres');
    p.escribir('nombre', 'Ana');
    p.escribir('correo', 'ana@foro.cl');
    p.escribir('clave', 'AnaDemo2026!');
    p.escribir('confirmacion', 'AnaDemo2026!');
    await p.pulsar('Crear cuenta');
    expect(api.hizo('POST', '/api/usuarios/usuarios')).toBeTrue();
  });
  it('recupera la contraseña con el código', async () => {
    const { api } = configurar();
    const p = await abrir('/recuperar');
    await p.pulsar('Solicitar código');
    expect(p.texto()).toContain('Ingresa un correo válido');
    p.escribir('rec-correo', 'nadie@foro.cl');
    api.fallo = {
      ruta: 'recuperar',
      status: 404,
      error: { detail: 'No existe una cuenta' },
    };
    await p.pulsar('Solicitar código');
    expect(p.texto()).toContain('No existe una cuenta');
    p.escribir('rec-correo', 'ana@foro.cl');
    await p.pulsar('Solicitar código');
    expect(p.texto()).toContain('123456');
    await p.pulsar('Cambiar contraseña');
    expect(p.texto()).toContain('Revisa el código');
    p.escribir('codigo', '123456');
    p.escribir('nueva-clave', 'NuevaDemo2026!');
    p.escribir('confirmar-clave', 'NuevaDemo2026!');
    api.fallo = {
      ruta: 'confirmar',
      status: 400,
      error: { detail: 'Código vencido' },
    };
    await p.pulsar('Cambiar contraseña');
    expect(p.texto()).toContain('Código vencido');
    await p.pulsar('Cambiar contraseña');
    expect(p.texto()).toContain('Contraseña actualizada');
  });
});
