import { api } from '../api.js';
import { $, el } from '../dom.js';

const LADO = 256;

// A foto quando há uma; senão, a inicial do nome.
function pintarFoto(raiz, { nome, foto }) {
  raiz.replaceChildren(foto ? el('img', { src: foto, alt: '' }) : [...nome][0].toUpperCase());
}

function mostrar(perfil) {
  $('perfil-nome').textContent = perfil.nome;
  $('conta-nome').textContent = perfil.nome;
  pintarFoto($('conta-foto'), perfil);
  pintarFoto($('perfil-foto'), perfil);
  $('tirar-foto').hidden = !perfil.foto;
  $('trocar-foto').textContent = perfil.foto ? 'Trocar foto' : 'Colocar foto';
}

// Corta o centro e reduz aqui mesmo: a foto original não sai do aparelho.
async function reduzir(arquivo) {
  let imagem;
  try {
    imagem = await createImageBitmap(arquivo);
  } catch {
    throw new Error('Não deu para abrir essa imagem. Tente uma foto JPG ou PNG.');
  }
  const corte = Math.min(imagem.width, imagem.height);
  const tela = el('canvas', { width: LADO, height: LADO });
  const pincel = tela.getContext('2d');
  pincel.fillStyle = '#fff'; // JPEG não tem transparência
  pincel.fillRect(0, 0, LADO, LADO);
  pincel.imageSmoothingQuality = 'high';
  pincel.drawImage(imagem, (imagem.width - corte) / 2, (imagem.height - corte) / 2, corte, corte, 0, 0, LADO, LADO);
  imagem.close();
  return tela.toDataURL('image/jpeg', 0.85);
}

function ligarFoto() {
  const salvar = async (obterFoto) => {
    const botoes = [$('trocar-foto'), $('tirar-foto')];
    $('erro-foto').textContent = '';
    botoes.forEach((b) => { b.disabled = true; });
    try {
      mostrar(await api.alterarPerfil({ foto: await obterFoto() }));
    } catch (erro) {
      $('erro-foto').textContent = erro.message;
    } finally {
      botoes.forEach((b) => { b.disabled = false; });
    }
  };
  $('trocar-foto').onclick = () => $('escolher-foto').click();
  $('tirar-foto').onclick = () => salvar(() => null);
  $('escolher-foto').onchange = (ev) => {
    const [arquivo] = ev.target.files;
    ev.target.value = ''; // permite escolher a mesma foto de novo
    if (arquivo) salvar(() => reduzir(arquivo));
  };
}

export function iniciarPerfil(perfil) {
  mostrar(perfil);
  ligarFoto();

  const form = $('form-tema');
  for (const campo of ['cor', 'modo']) form.elements[campo].value = window.tema.ler(campo);
  form.onchange = (ev) => window.tema.salvar(ev.target.name, ev.target.value);

  $('abrir-perfil').onclick = () => { $('erro-foto').textContent = ''; $('perfil').showModal(); };
  $('fechar-perfil').onclick = () => $('perfil').close();
}
