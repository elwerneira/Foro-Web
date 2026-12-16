import {
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { throwError } from 'rxjs';
import { Credenciales } from './credenciales';
import { ForoStore } from './foro-store';
import { configurar } from '../testing/api-falsa';
import { claveSegura, texto } from './validaciones';

describe('ForoStore consume las APIs', () => {
  it('carga categorías, temas y nombres de autores', async () => {
    const { api, store } = configurar();
    await store.cargar();
    expect(store.estado().temas.length).toBe(2);
    expect(store.autor(2)).toBe('Ana');
    expect(store.autor(99)).toBe('Cuenta eliminada');
    expect(store.categoria(1)?.nombre).toBe('Tecnologia');
    expect(api.hizo('GET', '/api/foro/categorias')).toBeTrue();
    expect(api.peticiones[0].headers.has('Authorization')).toBeFalse();
  });
  it('envía Basic Auth después de ingresar y la quita al salir', async () => {
    const { api, store } = configurar();
    await store.login(' ANA@foro.cl ', 'AnaDemo2026!');
    await store.cargar();
    expect(api.peticiones.at(-1)!.headers.get('Authorization')).toBe(
      'Basic ' + btoa('ana@foro.cl:AnaDemo2026!'),
    );
    expect(store.puedeEditar(2)).toBeTrue();
    expect(store.puedeEditar(3)).toBeFalse();
    store.salir();
    expect(store.actual()).toBeNull();
    await store.cargar();
    expect(api.peticiones.at(-1)!.headers.has('Authorization')).toBeFalse();
  });
  it('mantiene la sesión al recargar y la cierra si deja de ser válida', async () => {
    await configurar().store.login('ana@foro.cl', 'AnaDemo2026!');
    // Recargar la página crea servicios nuevos que leen sessionStorage.
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(
          withInterceptors([
            () => throwError(() => new HttpErrorResponse({ status: 401 })),
          ]),
        ),
      ],
    });
    const store = TestBed.inject(ForoStore);
    expect(store.actual()?.correo).toBe('ana@foro.cl');
    expect(TestBed.inject(Credenciales).clave).toBe('AnaDemo2026!');
    await expectAsync(store.eliminarTema(1)).toBeRejected();
    expect(store.actual()).toBeNull();
    expect(sessionStorage.length).toBe(0);
  });
  it('traduce los errores de las APIs a mensajes', async () => {
    const { api, store } = configurar();
    api.fallo = { ruta: 'login', status: 401 };
    await expectAsync(store.login('ana@foro.cl', 'x')).toBeRejectedWithError(
      'Correo o contraseña incorrectos.',
    );
    api.fallo = {
      ruta: 'usuarios',
      status: 409,
      error: { detail: 'Duplicado' },
    };
    await expectAsync(
      store.registrar('Ana', 'a@b.cl', 'x'),
    ).toBeRejectedWithError('Duplicado');
    api.fallo = {
      ruta: 'foro/temas',
      status: 403,
      error: { mensaje: 'Permiso insuficiente' },
    };
    await expectAsync(store.eliminarTema(1)).toBeRejectedWithError(
      'Permiso insuficiente',
    );
    api.fallo = { ruta: 'categorias', status: 0 };
    await store.cargar();
    expect(store.errorCarga()).toContain('No se pudo conectar');
  });
  it('conserva la clave anterior si el perfil se guarda sin una nueva', async () => {
    const { api, store } = configurar();
    await store.login('ana@foro.cl', 'AnaDemo2026!');
    await store.guardarPerfil('Ana', 'ana@foro.cl', '');
    const put = api.peticiones.find((p) => p.method === 'PUT')!;
    expect(put.body).toEqual({
      nombre: 'Ana',
      correo: 'ana@foro.cl',
      clave: null,
    });
    expect(api.peticiones.at(-1)!.headers.get('Authorization')).toBe(
      'Basic ' + btoa('ana@foro.cl:AnaDemo2026!'),
    );
  });
  it('protege la cuenta administradora y las cuentas con temas', async () => {
    const { api, store } = configurar();
    await store.cargar();
    api.rol = 'ADMIN';
    await store.login('admin@foro.cl', 'x');
    await expectAsync(store.eliminarCuenta()).toBeRejectedWithError(
      /administradora/,
    );
    api.rol = 'USUARIO';
    await store.login('ana@foro.cl', 'x');
    await expectAsync(store.eliminarCuenta()).toBeRejectedWithError(/temas/);
  });
  it('crea y actualiza temas, comentarios y categorías', async () => {
    const { api, store } = configurar();
    const datos = { titulo: 'Tema', contenido: 'Contenido', categoriaId: 1 };
    await store.guardarTema(datos);
    await store.guardarTema(datos, 1);
    await store.guardarComentario(1, 'Hola');
    await store.guardarComentario(1, 'Hola', 7);
    await store.eliminarComentario(1, 7);
    await store.guardarCategoria('Cine', 'Películas');
    await store.guardarCategoria('Cine', 'Películas', 1);
    expect(api.hizo('POST', '/api/foro/temas')).toBeTrue();
    expect(api.hizo('PUT', '/api/foro/temas/1')).toBeTrue();
    expect(api.hizo('POST', '/api/foro/temas/1/comentarios')).toBeTrue();
    expect(api.hizo('PUT', '/api/foro/comentarios/7')).toBeTrue();
    expect(api.hizo('DELETE', '/api/foro/comentarios/7')).toBeTrue();
    expect(api.hizo('PUT', '/api/foro/categorias/1')).toBeTrue();
  });
  it('banea y restaura mediante el microservicio de moderación', async () => {
    const { api, store } = configurar();
    await store.moderar('tema', 1, 'Publicidad');
    await store.moderar('comentario', 8, null);
    expect(api.hizo('PUT', '/api/moderacion/temas/1/baneo')).toBeTrue();
    expect(
      api.hizo('DELETE', '/api/moderacion/comentarios/8/baneo'),
    ).toBeTrue();
    expect(store.estado().moderacionTemas.length).toBe(2);
  });
  it('valida las reglas de contraseña y rechaza espacios vacíos', () => {
    for (const valor of [
      'Corta1!',
      'sinmayuscula1!',
      'SINMINUSCULA1!',
      'SinNumero!!',
      'SinSimbolo123',
      'Con espacios1!',
      'Aa1!' + 'a'.repeat(61),
    ])
      expect(claveSegura(new FormControl(valor))).not.toBeNull();
    expect(claveSegura(new FormControl('ValidaDemo2026!'))).toBeNull();
    expect(new FormControl('   ', texto(2, 80)).invalid).toBeTrue();
  });
});
