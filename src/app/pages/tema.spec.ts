import { abrir, configurar } from '../../testing/api-falsa';

describe('Pantallas de un tema', () => {
  async function preparar(url: string) {
    const entorno = configurar();
    await entorno.store.login('ana@foro.cl', 'AnaDemo2026!');
    await entorno.store.cargar();
    return { ...entorno, p: await abrir(url) };
  }
  it('publica, edita y elimina comentarios', async () => {
    const { api, p } = await preparar('/temas/1');
    expect(p.texto()).toContain('Buen tema');
    await p.pulsar('Publicar respuesta');
    expect(p.texto()).toContain('Escribe entre 2 y 2000');
    p.escribir('comentario', 'Muy de acuerdo');
    await p.pulsar('Publicar respuesta');
    expect(api.hizo('POST', '/api/foro/temas/1/comentarios')).toBeTrue();
    await p.pulsar('Editar');
    await p.pulsar('Cancelar edición');
    await p.pulsar('Editar');
    api.fallo = {
      ruta: 'comentarios/7',
      status: 403,
      error: { detail: 'No puedes' },
    };
    await p.pulsar('Guardar respuesta');
    expect(p.texto()).toContain('No puedes');
    await p.pulsar('Eliminar');
    await p.pulsar('Cancelar');
    await p.pulsar('Eliminar');
    api.fallo = { ruta: 'comentarios/7', status: 500 };
    await p.pulsar('Confirmar');
    await p.pulsar('Confirmar');
    expect(api.hizo('DELETE', '/api/foro/comentarios/7')).toBeTrue();
  });
  it('elimina el tema solo con confirmación', async () => {
    const { api, p } = await preparar('/temas/1');
    await p.pulsar('Eliminar tema');
    await p.pulsar('Cancelar');
    await p.pulsar('Eliminar tema');
    api.fallo = {
      ruta: 'temas/1',
      status: 409,
      error: { detail: 'Tiene comentarios' },
    };
    await p.pulsar('Confirmar eliminación');
    expect(p.texto()).toContain('Tiene comentarios');
    await p.pulsar('Eliminar tema');
    await p.pulsar('Confirmar eliminación');
    expect(api.hizo('DELETE', '/api/foro/temas/1')).toBeTrue();
  });
  it('avisa si el tema no existe', async () => {
    const { p } = await preparar('/temas/99');
    expect(p.texto()).toContain('Tema no disponible');
  });
  it('valida y publica un tema nuevo', async () => {
    const { api, p } = await preparar('/temas/nuevo');
    await p.pulsar('Publicar tema');
    expect(p.texto()).toContain('Usa entre 5 y 150');
    p.escribir('titulo', 'Un tema nuevo');
    p.escribir('contenido', 'Contenido suficientemente largo');
    const lista = p.harness.routeNativeElement!.querySelector('select')!;
    lista.selectedIndex = 1;
    lista.dispatchEvent(new Event('change'));
    api.fallo = {
      ruta: 'temas',
      status: 400,
      error: { detail: 'Datos inválidos' },
    };
    await p.pulsar('Publicar tema');
    expect(p.texto()).toContain('Datos inválidos');
    await p.pulsar('Publicar tema');
    expect(api.hizo('POST', '/api/foro/temas')).toBeTrue();
  });
  it('edita solo temas propios', async () => {
    const propio = await preparar('/temas/1/editar');
    expect(propio.p.texto()).toContain('Editar conversación');
    await propio.p.harness.navigateByUrl('/');
    await propio.p.harness.navigateByUrl('/temas/2/editar');
    await propio.p.actualizar();
    expect(propio.p.texto()).toContain('No tienes acceso');
  });
});
