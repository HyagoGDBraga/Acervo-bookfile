import { $ } from '../dom.js';

// Resolve com true só se a pessoa clicar no botão da ação; Esc cancela.
export function confirmar({ titulo, texto, acao }) {
  const janela = $('confirmar');
  $('confirmar-titulo').textContent = titulo;
  $('confirmar-texto').textContent = texto;
  $('confirmar-sim').textContent = acao;
  janela.returnValue = '';
  janela.showModal();
  return new Promise((ok) => {
    janela.addEventListener('close', () => ok(janela.returnValue === 'sim'), { once: true });
  });
}
