// Script comum (não é módulo) e no <head>: aplica o tema antes de a página
// aparecer, para não piscar em rosa. O Perfil usa window.tema para trocar.
(() => {
  const PADRAO = { cor: 'rosa', modo: 'auto' };
  const VALORES = { cor: ['rosa', 'azul', 'verde', 'grafite', 'violeta'], modo: ['auto', 'claro', 'escuro'] };
  const sistemaEscuro = matchMedia('(prefers-color-scheme: dark)');

  const ler = (campo) => {
    const valor = localStorage.getItem(`tema-${campo}`);
    return VALORES[campo].includes(valor) ? valor : PADRAO[campo];
  };

  function aplicar() {
    const modo = ler('modo');
    const escuro = modo === 'escuro' || (modo === 'auto' && sistemaEscuro.matches);
    const raiz = document.documentElement;
    raiz.dataset.cor = ler('cor');
    raiz.dataset.modo = escuro ? 'escuro' : 'claro';
    // Cor da barra do aplicativo instalado e do navegador no celular.
    document.querySelector('meta[name="theme-color"]').content =
      getComputedStyle(raiz).getPropertyValue('--lateral').trim();
  }

  window.tema = {
    ler,
    salvar(campo, valor) {
      localStorage.setItem(`tema-${campo}`, valor);
      aplicar();
    },
  };
  sistemaEscuro.addEventListener('change', aplicar);
  aplicar();
})();
