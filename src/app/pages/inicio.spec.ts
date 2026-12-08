import { abrir, configurar } from '../../testing/api-falsa';

describe('Pantalla de inicio', () => {
  it('lista, filtra por categoría y busca en el microservicio', async () => {
    const { api, store } = configurar();
    await store.cargar();
    const p = await abrir('/');
    expect(p.texto()).toContain('Aprender Java');
    const categoria = [
      ...p.harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>(
        '.category-button',
      ),
    ];
    categoria[2].click();
    await p.actualizar();
    expect(p.texto()).not.toContain('Aprender Java');
    categoria[0].click();
    const buscador = p.harness.routeNativeElement!.querySelector('input')!;
    buscador.value = 'juegos';
    buscador.dispatchEvent(new Event('input'));
    await p.actualizar();
    expect(api.peticiones.at(-1)!.params.get('q')).toBe('juegos');
    expect(p.texto()).not.toContain('Aprender Java');
    api.fallo = { ruta: 'temas', status: 500 };
    buscador.value = 'nada';
    buscador.dispatchEvent(new Event('input'));
    await p.actualizar();
    await p.pulsar('Ver todas');
    expect(p.texto()).toContain('Aprender Java');
  });
});
