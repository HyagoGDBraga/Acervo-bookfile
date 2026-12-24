import { sessao } from './sessao.js';

const SEM_CONEXAO = 'Sem conexão com o servidor. Confira a internet e tente de novo.';

let aoExpirar = () => {};
export const quandoSessaoExpirar = (funcao) => { aoExpirar = funcao; };

function falhar(status, dados) {
  if (status === 401 && sessao.token) aoExpirar();
  throw new Error(dados?.erro || 'O servidor não conseguiu responder. Tente de novo.');
}

async function pedir(rota, { metodo = 'GET', json } = {}) {
  const headers = {};
  if (sessao.token) headers.Authorization = `Bearer ${sessao.token}`;
  if (json) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`/api${rota}`, { method: metodo, headers, body: json && JSON.stringify(json) });
  } catch {
    throw new Error(SEM_CONEXAO);
  }
  const dados = res.status === 204 ? null : await res.json().catch(() => null);
  return res.ok ? dados : falhar(res.status, dados);
}

// XMLHttpRequest porque o fetch não informa o progresso do envio.
async function enviar(form, aoProgredir) {
  const xhr = new XMLHttpRequest();
  await new Promise((ok, erro) => {
    xhr.open('POST', '/api/arquivos');
    xhr.setRequestHeader('Authorization', `Bearer ${sessao.token}`);
    xhr.responseType = 'json';
    xhr.upload.onprogress = (ev) => ev.lengthComputable && aoProgredir(ev.loaded / ev.total);
    xhr.onload = ok;
    xhr.onerror = () => erro(new Error(SEM_CONEXAO));
    xhr.send(form);
  });
  return xhr.status === 201 ? xhr.response : falhar(xhr.status, xhr.response);
}

export const api = {
  entrar: (dados) => pedir('/auth/login', { metodo: 'POST', json: dados }),
  cadastrar: (dados) => pedir('/auth/cadastro', { metodo: 'POST', json: dados }),
  opcoes: () => pedir('/arquivos/opcoes'),
  listar: (filtros) => pedir(`/arquivos?${new URLSearchParams(filtros)}`),
  enviar,
  alterar: (id, mudancas) => pedir(`/arquivos/${id}`, { metodo: 'PATCH', json: mudancas }),
  excluir: (id) => pedir(`/arquivos/${id}`, { metodo: 'DELETE' }),
  linkDownload: async (id) => (await pedir(`/arquivos/${id}/download`)).url,
};
