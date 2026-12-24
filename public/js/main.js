import { quandoSessaoExpirar } from './api.js';
import { interromperEnvio } from './componentes/envio.js';
import { $ } from './dom.js';
import { iniciarInstalacao } from './instalar.js';
import { sessao } from './sessao.js';
import { abrirAcervo } from './telas/acervo.js';
import { iniciarLogin } from './telas/login.js';

const TELAS = ['tela-login', 'tela-falha', 'tela-acervo'];
const mostrar = (tela) => TELAS.forEach((id) => { $(id).hidden = id !== tela; });

// Recarregar a página é o jeito mais seguro de não deixar dados de uma conta na outra.
function sair(aviso) {
  interromperEnvio();
  sessao.limpar();
  if (aviso) sessionStorage.setItem('aviso', aviso);
  location.reload();
}

async function abrir() {
  try {
    await abrirAcervo();
    mostrar('tela-acervo');
  } catch (erro) {
    if (!sessao.token) return; // a sessão expirou e a página está recarregando
    $('motivo-falha').textContent = erro.message;
    mostrar('tela-falha');
  }
}

quandoSessaoExpirar(() => sair('Sua sessão expirou. Entre de novo.'));
iniciarInstalacao();
iniciarLogin({ aoEntrar: abrir });
$('sair').onclick = () => sair();
$('tentar-de-novo').onclick = abrir;

if (sessao.token) {
  abrir();
} else {
  $('erro-login').textContent = sessionStorage.getItem('aviso') ?? '';
  sessionStorage.removeItem('aviso');
  mostrar('tela-login');
}
