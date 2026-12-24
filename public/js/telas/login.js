import { api } from '../api.js';
import { $ } from '../dom.js';
import { sessao } from '../sessao.js';

let cadastrando = false;

function alternar() {
  cadastrando = !cadastrando;
  $('so-cadastro').hidden = !cadastrando;
  $('so-cadastro').disabled = !cadastrando; // desligado, não é validado nem enviado
  $('form-login').elements.senha.autocomplete = cadastrando ? 'new-password' : 'current-password';
  $('botao-entrar').textContent = cadastrando ? 'Criar conta' : 'Entrar';
  $('alternar-cadastro').textContent = cadastrando ? 'Já tenho conta' : 'Criar minha conta';
  $('erro-login').textContent = '';
}

export function iniciarLogin({ aoEntrar }) {
  $('alternar-cadastro').onclick = alternar;
  $('form-login').onsubmit = async (ev) => {
    ev.preventDefault();
    const form = ev.target;
    const dados = Object.fromEntries(new FormData(form));
    $('erro-login').textContent = '';
    $('botao-entrar').disabled = true;
    try {
      sessao.salvar(await (cadastrando ? api.cadastrar(dados) : api.entrar(dados)));
      form.reset();
      await aoEntrar();
    } catch (erro) {
      $('erro-login').textContent = erro.message;
    } finally {
      $('botao-entrar').disabled = false;
    }
  };
}
