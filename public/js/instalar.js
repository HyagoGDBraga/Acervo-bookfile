import { $ } from './dom.js';

// O navegador avisa quando o site pode ser instalado; no iPhone isso não existe
// e a instalação é pelo menu Compartilhar.
export function iniciarInstalacao() {
  let convite;
  window.addEventListener('beforeinstallprompt', (ev) => {
    ev.preventDefault();
    convite = ev;
    $('instalar').hidden = false;
  });
  window.addEventListener('appinstalled', () => { $('instalar').hidden = true; });
  $('instalar').onclick = () => {
    $('instalar').hidden = true; // cada convite só pode ser usado uma vez
    convite.prompt();
  };

  navigator.serviceWorker?.register('/sw.js').catch(console.error);
}
