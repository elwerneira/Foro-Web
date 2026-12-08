import { abrir, configurar } from '../testing/api-falsa';

describe('Accesos a las pantallas', () => {
  it('redirige al visitante que intenta publicar', async () => {
    configurar();
    const p = await abrir('/temas/nuevo');
    expect(p.texto()).toContain('Iniciar sesión');
  });
  it('impide entrar a administración con rol Usuario', async () => {
    const { store } = configurar();
    await store.login('ana@foro.cl', 'x');
    const p = await abrir('/administracion');
    expect(p.texto()).toContain('Todas las conversaciones');
  });
});
