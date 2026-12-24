import { $ } from '../dom.js';
import { sessao } from '../sessao.js';

export function iniciarPerfil() {
  $('perfil-nome').textContent = sessao.nome;

  const form = $('form-tema');
  for (const campo of ['cor', 'modo']) form.elements[campo].value = window.tema.ler(campo);
  form.onchange = (ev) => window.tema.salvar(ev.target.name, ev.target.value);

  $('abrir-perfil').onclick = () => $('perfil').showModal();
  $('fechar-perfil').onclick = () => $('perfil').close();
}
