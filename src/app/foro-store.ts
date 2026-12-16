import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject, firstValueFrom, Observable } from 'rxjs';
import { Credenciales } from './credenciales';
import {
  Autor,
  Categoria,
  Comentario,
  ComentarioModerado,
  Estado,
  Perfil,
  Tema,
  TemaModerado,
  Tipo,
} from './models';

// Cada prefijo lo redirige proxy.conf.json a un microservicio.
const USUARIOS = '/api/usuarios';
const FORO = '/api/foro';
const MODERACION = '/api/moderacion';
const COLORES = ['green', 'blue', 'purple', 'orange', 'pink'];

@Injectable({ providedIn: 'root' })
export class ForoStore {
  // Singleton por la inyección raíz; los componentes observan los cambios del servicio.
  private readonly cambios = new BehaviorSubject<Estado>({
    autores: [],
    categorias: [],
    temas: [],
    comentarios: [],
    moderacionTemas: [],
    moderacionComentarios: [],
  });
  readonly estado$ = this.cambios.asObservable();
  readonly estado = toSignal(this.estado$, {
    initialValue: this.cambios.value,
  });
  private readonly sesion = signal<Perfil | null>(
    JSON.parse(sessionStorage.getItem('perfil') ?? 'null'),
  );
  readonly actual = this.sesion.asReadonly();
  readonly errorCarga = signal('');
  private readonly http = inject(HttpClient);
  private readonly credenciales = inject(Credenciales);

  puedeEditar(autorId: number) {
    const u = this.actual();
    return !!u && (u.id === autorId || u.rol === 'ADMIN');
  }
  autor(id: number) {
    return (
      this.estado().autores.find((u) => u.id === id)?.nombre ??
      'Cuenta eliminada'
    );
  }
  categoria(id: number) {
    return this.estado().categorias.find((c) => c.id === id);
  }
  color(categoriaId: number) {
    return COLORES[categoriaId % COLORES.length];
  }

  async cargar() {
    try {
      const [autores, categorias, temas] = await Promise.all([
        this.pedir(this.http.get<Autor[]>(`${USUARIOS}/usuarios/nombres`)),
        this.pedir(this.http.get<Categoria[]>(`${FORO}/categorias`)),
        this.pedir(this.http.get<Tema[]>(`${FORO}/temas`)),
      ]);
      this.cambiar({ autores, categorias, temas });
      this.errorCarga.set('');
    } catch (e) {
      this.errorCarga.set((e as Error).message);
    }
  }
  buscar(q: string) {
    return this.pedir(
      this.http.get<Tema[]>(`${FORO}/temas`, { params: { q } }),
    );
  }
  async cargarComentarios(temaId: number) {
    this.cambiar({ comentarios: [] });
    this.cambiar({
      comentarios: await this.pedir(
        this.http.get<Comentario[]>(`${FORO}/temas/${temaId}/comentarios`),
      ),
    });
  }

  async login(correo: string, clave: string) {
    correo = correo.trim().toLowerCase();
    this.credenciales.usar(correo, clave);
    try {
      this.iniciar(
        await this.pedir(
          this.http.post<Perfil>(`${USUARIOS}/auth/login`, null),
        ),
      );
    } catch (e) {
      this.salir();
      throw e;
    }
  }
  salir() {
    this.credenciales.borrar();
    this.sesion.set(null);
  }
  async registrar(nombre: string, correo: string, clave: string) {
    this.salir();
    await this.pedir(
      this.http.post(`${USUARIOS}/usuarios`, { nombre, correo, clave }),
    );
    await this.login(correo, clave);
    await this.cargar();
  }
  async guardarPerfil(nombre: string, correo: string, clave: string) {
    const perfil = await this.pedir(
      this.http.put<Perfil>(`${USUARIOS}/usuarios/${this.actual()!.id}`, {
        nombre,
        correo,
        clave: clave || null,
      }),
    );
    // Basic Auth: si cambió el correo o la clave hay que volver a armar la cabecera.
    this.credenciales.usar(perfil.correo, clave || this.credenciales.clave);
    this.iniciar(perfil);
    await this.cargar();
  }
  async eliminarCuenta() {
    const u = this.actual()!;
    if (u.rol === 'ADMIN')
      throw new Error('La cuenta administradora no se puede eliminar.');
    if (this.estado().temas.some((t) => t.autorId === u.id))
      throw new Error('Primero elimina tus temas publicados.');
    await this.pedir(this.http.delete(`${USUARIOS}/usuarios/${u.id}`));
    this.salir();
    await this.cargar();
  }
  async solicitarRecuperacion(correo: string) {
    const respuesta = await this.pedir(
      this.http.post<{ codigo: string }>(`${USUARIOS}/auth/recuperar`, {
        correo,
      }),
    );
    return respuesta.codigo;
  }
  async recuperar(correo: string, codigo: string, clave: string) {
    this.salir();
    await this.pedir(
      this.http.post(`${USUARIOS}/auth/recuperar/confirmar`, {
        correo,
        codigo,
        clave,
      }),
    );
  }

  async guardarTema(
    datos: Pick<Tema, 'titulo' | 'contenido' | 'categoriaId'>,
    id?: number,
  ) {
    const tema = await this.pedir(
      id
        ? this.http.put<Tema>(`${FORO}/temas/${id}`, datos)
        : this.http.post<Tema>(`${FORO}/temas`, datos),
    );
    await this.cargar();
    return tema.id;
  }
  async eliminarTema(id: number) {
    await this.pedir(this.http.delete(`${FORO}/temas/${id}`));
    await this.cargar();
  }
  async guardarComentario(temaId: number, contenido: string, id?: number) {
    await this.pedir(
      id
        ? this.http.put(`${FORO}/comentarios/${id}`, { contenido })
        : this.http.post(`${FORO}/temas/${temaId}/comentarios`, { contenido }),
    );
    await this.cargarComentarios(temaId);
    await this.cargar();
  }
  async eliminarComentario(temaId: number, id: number) {
    await this.pedir(this.http.delete(`${FORO}/comentarios/${id}`));
    await this.cargarComentarios(temaId);
    await this.cargar();
  }
  async guardarCategoria(nombre: string, descripcion: string, id?: number) {
    const datos = { nombre, descripcion };
    await this.pedir(
      id
        ? this.http.put(`${FORO}/categorias/${id}`, datos)
        : this.http.post(`${FORO}/categorias`, datos),
    );
    await this.cargar();
  }

  async cargarModeracion() {
    const [moderacionTemas, moderacionComentarios] = await Promise.all([
      this.pedir(this.http.get<TemaModerado[]>(`${MODERACION}/temas`)),
      this.pedir(
        this.http.get<ComentarioModerado[]>(`${MODERACION}/comentarios`),
      ),
    ]);
    this.cambiar({ moderacionTemas, moderacionComentarios });
  }
  // motivo null = restaurar
  async moderar(tipo: Tipo, id: number, motivo: string | null) {
    const ruta = `${MODERACION}/${tipo}s/${id}/baneo`;
    await this.pedir(
      motivo === null
        ? this.http.delete(ruta)
        : this.http.put(ruta, { motivo }),
    );
    await this.cargarModeracion();
    await this.cargar();
  }

  private iniciar(perfil: Perfil) {
    sessionStorage.setItem('perfil', JSON.stringify(perfil));
    this.sesion.set(perfil);
  }

  private cambiar(parte: Partial<Estado>) {
    this.cambios.next({ ...this.cambios.value, ...parte });
  }
  private async pedir<T>(peticion: Observable<T>) {
    try {
      return await firstValueFrom(peticion);
    } catch (e) {
      const { status, error } = e as HttpErrorResponse;
      // Una sesión restaurada puede haber quedado obsoleta (clave cambiada o cuenta borrada).
      if (status === 401 && this.actual()) this.salir();
      throw new Error(
        error?.detail ??
          error?.mensaje ??
          (status === 401
            ? 'Correo o contraseña incorrectos.'
            : 'No se pudo conectar con el servicio. Intenta nuevamente.'),
      );
    }
  }
}
