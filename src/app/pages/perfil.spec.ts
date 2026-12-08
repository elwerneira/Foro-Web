import { abrir, configurar } from '../../testing/api-falsa';

describe('Pantalla de perfil', () => {
  async function preparar() {
    const entorno = configurar();
    await entorno.store.login('ana@foro.cl', 'AnaDemo2026!');
    return { ...entorno, p: await abrir('/perfil') };
  }
  it('valida, guarda y muestra errores', async () => {
    const { api, p } = await preparar();
    p.escribir('nombre', ' ');
    await p.pulsar('Guardar cambios');
    expect(p.texto()).toContain('Revisa el nombre');
    p.escribir('nombre', 'Ana María');
    await p.pulsar('Guardar cambios');
    expect(p.texto()).toContain('Tu perfil se actualizó.');
    api.fallo = {
      ruta: 'usuarios/2',
      status: 409,
      error: { detail: 'Correo en uso' },
    };
    await p.pulsar('Guardar cambios');
    expect(p.texto()).toContain('Correo en uso');
  });
  it('pide confirmación antes de eliminar la cuenta', async () => {
    const { api, store, p } = await preparar();
    await p.pulsar('Eliminar cuenta');
    await p.pulsar('Cancelar');
    await p.pulsar('Eliminar cuenta');
    api.fallo = {
      ruta: 'usuarios/2',
      status: 403,
      error: { detail: 'Sin permiso' },
    };
    await p.pulsar('Sí, eliminar cuenta');
    expect(p.texto()).toContain('Sin permiso');
    await p.pulsar('Eliminar cuenta');
    await p.pulsar('Sí, eliminar cuenta');
    expect(store.actual()).toBeNull();
  });
});
