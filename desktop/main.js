import { app, BrowserWindow, dialog, Menu, session, shell } from 'electron';
import { fileURLToPath } from 'node:url';

// Este aplicativo é só uma janela para o site: não guarda chaves nem arquivos.
// ACERVO_URL serve para testar com outro endereço.
const SITE = (!app.isPackaged && process.env.ACERVO_URL) || 'https://acervo-bookfile.onrender.com';
const ORIGEM = new URL(SITE).origin;
const caminho = (nome) => fileURLToPath(new URL(nome, import.meta.url));

let janela;

const abrirFora = (url) => { if (url.startsWith('https://')) shell.openExternal(url); };

function criarJanela() {
  janela = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 380,
    minHeight: 500,
    title: 'Meu Acervo',
    icon: caminho('icone.png'),
    backgroundColor: '#efa2d6',
    // `plugins` liga o leitor de PDF, usado na prévia.
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, plugins: true },
  });
  const pagina = janela.webContents;

  // "Abrir em nova aba" começa vazia e depois recebe o link do arquivo.
  pagina.setWindowOpenHandler(({ url }) => {
    if (url === 'about:blank') {
      return { action: 'allow', overrideBrowserWindowOptions: { width: 1000, height: 800, title: 'Meu Acervo' } };
    }
    abrirFora(url);
    return { action: 'deny' };
  });

  pagina.on('did-fail-load', (ev, codigo, motivo, url, principal) => {
    const CANCELADO = -3; // acontece em downloads, não é falha
    if (principal && codigo !== CANCELADO) janela.loadFile(caminho('sem-conexao.html'), { query: { site: SITE } });
  });

  // Fechar no meio de um envio: sem isto, a janela não fecharia nem avisaria.
  pagina.on('will-prevent-unload', (ev) => {
    const escolha = dialog.showMessageBoxSync(janela, {
      type: 'warning',
      message: 'Há arquivos sendo enviados.',
      detail: 'Se sair agora, o envio será interrompido.',
      buttons: ['Continuar enviando', 'Sair mesmo assim'],
      defaultId: 0,
      cancelId: 0,
    });
    if (escolha === 1) ev.preventDefault();
  });

  janela.loadURL(SITE);
}

// A janela principal só navega no próprio site. Downloads do Supabase passam:
// o Electron os trata como arquivo, e não como página.
app.on('web-contents-created', (ev, conteudo) => {
  conteudo.on('will-navigate', (navegacao) => {
    if (!janela || conteudo !== janela.webContents) return;
    const { origin, hostname } = new URL(navegacao.url);
    if (origin === ORIGEM || hostname.endsWith('.supabase.co')) return;
    navegacao.preventDefault();
    abrirFora(navegacao.url);
  });
});

if (app.requestSingleInstanceLock()) {
  app.on('second-instance', () => {
    if (janela.isMinimized()) janela.restore();
    janela.focus();
  });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    // O site não usa câmera, microfone, localização nem notificações.
    session.defaultSession.setPermissionRequestHandler((pagina, permissao, responder) => responder(false));
    criarJanela();
  });
} else {
  app.quit();
}
