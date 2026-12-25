import { el, icone, preencherSelect } from '../dom.js';
import { formatarData, formatarTamanho, tipoDe } from '../formato.js';

export function criarItem(item, opcoes, { aoAlterar, aoVer, aoEditar, aoBaixar, aoExcluir }) {
  const { rotulo, grupo } = tipoDe(item.nome);

  const seletor = (campo, rotuloCampo, valores) => {
    const select = el('select', { 'aria-label': `${rotuloCampo} de ${item.nome}` });
    preencherSelect(select, valores, { valor: item[campo] });
    select.onchange = async () => {
      select.disabled = true;
      await aoAlterar(item, { [campo]: select.value });
      select.value = item[campo]; // se a alteração falhou, volta ao valor anterior
      select.disabled = false;
    };
    return select;
  };

  const botao = (nome, rotuloBotao, classe, acao) => el('button', {
    type: 'button',
    className: `so-icone ${classe}`,
    title: rotuloBotao,
    'aria-label': `${rotuloBotao} ${item.nome}`,
    onclick: async (ev) => {
      const alvo = ev.currentTarget;
      alvo.disabled = true;
      await acao(item);
      alvo.disabled = false;
    },
  }, icone(nome));

  return el('li', { className: 'item' },
    el('label', { className: 'marcar' },
      el('input', { type: 'checkbox', value: item.id, 'aria-label': `Marcar ${item.nome}` }), // só aparece ao selecionar vários
      el('span', { className: `tipo tipo-${grupo}`, textContent: rotulo, 'aria-hidden': 'true' })),
    el('div', { className: 'info' },
      el('button', { type: 'button', className: 'nome', textContent: item.nome, title: 'Ver arquivo', onclick: () => aoVer(item) }),
      el('small', { textContent: `${formatarTamanho(item.tamanho)}, guardado em ${formatarData(item.criado_em)}` })),
    el('div', { className: 'ajustes' },
      seletor('categoria', 'Categoria', opcoes.categorias),
      seletor('serie', 'Série', opcoes.series),
      seletor('disciplina', 'Disciplina', opcoes.disciplinas)),
    el('div', { className: 'botoes' },
      botao('ver', 'Ver', 'ver', aoVer),
      botao('editar', 'Editar', '', aoEditar),
      botao('baixar', 'Baixar', '', aoBaixar),
      botao('excluir', 'Excluir', 'perigo', aoExcluir)));
}
