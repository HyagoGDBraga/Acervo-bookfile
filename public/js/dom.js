export const $ = (id) => document.getElementById(id);

// Cria um elemento. Propriedades com hífen (aria-*, data-*) viram atributos.
export function el(tag, props = {}, ...filhos) {
  const no = document.createElement(tag);
  for (const [nome, valor] of Object.entries(props)) {
    if (nome.includes('-')) no.setAttribute(nome, valor);
    else no[nome] = valor;
  }
  no.append(...filhos);
  return no;
}

// Os desenhos ficam nos <symbol> do index.html.
export function icone(nome) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'icone');
  svg.setAttribute('aria-hidden', 'true');
  const uso = document.createElementNS(NS, 'use');
  uso.setAttribute('href', `#i-${nome}`);
  svg.append(uso);
  return svg;
}

export function preencherSelect(select, itens, { primeiro, valor = '' } = {}) {
  select.replaceChildren(
    ...(primeiro ? [new Option(primeiro, '')] : []),
    ...itens.map((item) => new Option(item, item)),
  );
  select.value = valor;
}
