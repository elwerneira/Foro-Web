import { abrir, configurar } from '../../testing/api-falsa';

describe('Pantalla de administración', () => {
  async function preparar() {
    const entorno = configurar();
    entorno.api.rol = 'ADMIN';
    await entorno.store.login('admin@foro.cl', 'x');
    await entorno.store.cargar();
    return { ...entorno, p: await abrir('/administracion') };
  }
  it('retira un tema con motivo y restaura el retirado', async () => {
    const { api, p } = await preparar();
    expect(p.texto()).toContain('Motivo: Publicidad');
    await p.pulsar('Retirar tema');
    await p.pulsar('Cancelar');
    await p.pulsar('Retirar tema');
    await p.pulsar('Confirmar retiro');
    expect(p.texto()).toContain('Indica un motivo');
    p.escribir('motivo', 'Fuera de las normas');
    api.fallo = { ruta: 'baneo', status: 500 };
    await p.pulsar('Confirmar retiro');
    expect(p.texto()).toContain('No se pudo conectar');
    await p.pulsar('Confirmar retiro');
    expect(api.hizo('PUT', '/api/moderacion/temas/1/baneo')).toBeTrue();
    api.fallo = { ruta: 'baneo', status: 500 };
    await p.pulsar('Restaurar');
    await p.pulsar('Restaurar');
    expect(api.hizo('DELETE', '/api/moderacion/temas/2/baneo')).toBeTrue();
    await p.pulsar('Comentarios');
    expect(p.texto()).toContain('Spam');
  });
  it('crea y edita categorías', async () => {
    const { api, p } = await preparar();
    await p.pulsar('Categorías');
    await p.pulsar('Guardar categoría');
    expect(p.texto()).toContain('Nombre de 3–80');
    await p.pulsar('Editar categoría');
    await p.pulsar('Cancelar');
    await p.pulsar('Editar categoría');
    api.fallo = {
      ruta: 'categorias',
      status: 409,
      error: { detail: 'Ya existe' },
    };
    await p.pulsar('Guardar categoría');
    expect(p.texto()).toContain('Ya existe');
    await p.pulsar('Guardar categoría');
    expect(p.texto()).toContain('Categoría guardada.');
  });
  it('muestra el error si moderación no responde', async () => {
    const entorno = configurar();
    entorno.api.rol = 'ADMIN';
    await entorno.store.login('admin@foro.cl', 'x');
    entorno.api.fallo = { ruta: 'moderacion', status: 0 };
    const p = await abrir('/administracion');
    expect(p.texto()).toContain('No se pudo conectar');
  });
});
