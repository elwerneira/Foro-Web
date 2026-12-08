export type Rol = 'USUARIO' | 'ADMIN';
export interface Perfil {
  id: number;
  nombre: string;
  correo: string;
  rol: Rol;
}
export type Autor = Pick<Perfil, 'id' | 'nombre'>;
export interface Categoria {
  id: number;
  nombre: string;
  descripcion: string;
}
export interface Tema {
  id: number;
  titulo: string;
  contenido: string;
  categoriaId: number;
  autorId: number;
  respuestas: number;
}
export interface Comentario {
  id: number;
  temaId: number;
  autorId: number;
  contenido: string;
}
// motivo null = visible
export type TemaModerado = Omit<Tema, 'respuestas'> & { motivo: string | null };
export type ComentarioModerado = Comentario & { motivo: string | null };
export type Tipo = 'tema' | 'comentario';
export interface Estado {
  autores: Autor[];
  categorias: Categoria[];
  temas: Tema[];
  comentarios: Comentario[];
  moderacionTemas: TemaModerado[];
  moderacionComentarios: ComentarioModerado[];
}
