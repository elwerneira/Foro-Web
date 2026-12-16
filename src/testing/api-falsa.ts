// Utilidad de pruebas (no contiene casos): simula los tres microservicios sin red ni Oracle.
import {
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpRequest,
  HttpResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { routes } from '../app/app.routes';
import { autenticacion } from '../app/auth.interceptor';
import { ForoStore } from '../app/foro-store';

export class ApiFalsa {
  peticiones: HttpRequest<unknown>[] = [];
  // Si tiene valor, la siguiente petición que lo contenga responde con ese error.
  fallo: { ruta: string; status: number; error?: unknown } | null = null;
  rol: 'USUARIO' | 'ADMIN' = 'USUARIO';
  temas = [
    {
      id: 1,
      titulo: 'Aprender Java',
      contenido: 'Recursos para Java',
      categoriaId: 1,
      autorId: 2,
      respuestas: 1,
    },
    {
      id: 2,
      titulo: 'Juegos',
      contenido: 'Juegos cooperativos',
      categoriaId: 2,
      autorId: 3,
      respuestas: 0,
    },
  ];

  responder(p: HttpRequest<unknown>): unknown {
    const url = p.url.replace('/api/', '');
    const perfil = {
      id: 2,
      nombre: 'Ana',
      correo: 'ana@foro.cl',
      rol: this.rol,
    };
    if (url === 'usuarios/usuarios/nombres') return [{ id: 2, nombre: 'Ana' }];
    if (url === 'usuarios/auth/login') return perfil;
    if (url === 'usuarios/auth/recuperar') return { codigo: '123456' };
    if (url.startsWith('usuarios/usuarios/') && p.method === 'PUT')
      return perfil;
    if (url === 'foro/categorias' && p.method === 'GET')
      return [
        { id: 1, nombre: 'Tecnologia', descripcion: 'Computacion' },
        { id: 2, nombre: 'Videojuegos', descripcion: 'Juegos y más' },
      ];
    if (url === 'foro/temas' && p.method === 'GET')
      return p.params.has('q') ? [this.temas[1]] : this.temas;
    if (
      url.endsWith('/comentarios') &&
      p.method === 'GET' &&
      url.startsWith('foro')
    )
      return [{ id: 7, temaId: 1, autorId: 2, contenido: 'Buen tema' }];
    if (url === 'moderacion/temas')
      return [
        { ...this.temas[0], motivo: null },
        { ...this.temas[1], motivo: 'Publicidad' },
      ];
    if (url === 'moderacion/comentarios')
      return [
        { id: 7, temaId: 1, autorId: 2, contenido: 'Buen tema', motivo: null },
        {
          id: 8,
          temaId: 1,
          autorId: 9,
          contenido: 'Spam',
          motivo: 'Publicidad',
        },
      ];
    return { id: 1 };
  }
  hizo(method: string, url: string) {
    return this.peticiones.some((p) => p.method === method && p.url === url);
  }
}

export function configurar() {
  sessionStorage.clear();
  const api = new ApiFalsa();
  const falsa: HttpInterceptorFn = (p) => {
    api.peticiones.push(p);
    const f = api.fallo;
    if (f && p.url.includes(f.ruta)) {
      api.fallo = null;
      return throwError(
        () => new HttpErrorResponse({ status: f.status, error: f.error }),
      );
    }
    return of(new HttpResponse({ body: api.responder(p) }));
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes),
      provideHttpClient(withInterceptors([autenticacion, falsa])),
    ],
  });
  return { api, store: TestBed.inject(ForoStore) };
}

export const esperar = () => new Promise((r) => setTimeout(r, 20));

// Abre una pantalla real y entrega funciones para usarla como una persona.
export async function abrir(url: string) {
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  const raiz = () => harness.routeNativeElement!;
  const actualizar = async () => {
    await esperar();
    harness.detectChanges();
  };
  await actualizar();
  return {
    harness,
    actualizar,
    texto: () => raiz().textContent!.replace(/\s+/g, ' '),
    escribir(id: string, valor: string) {
      const e = raiz().querySelector<HTMLInputElement>('#' + id)!;
      e.value = valor;
      e.dispatchEvent(new Event('input'));
    },
    async pulsar(etiqueta: string, indice = 0) {
      const botones = [...raiz().querySelectorAll('button')].filter(
        (b) => b.textContent!.trim().replace(/\s+/g, ' ') === etiqueta,
      );
      botones[indice].click();
      await actualizar();
    },
  };
}
