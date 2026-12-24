import { ErroHttp } from '../lib/erros.js';

// O Express reconhece tratadores de erro pelos quatro parâmetros.
export function tratarErros(erro, req, res, next) {
  if (res.headersSent) return next(erro);
  if (erro instanceof ErroHttp) return res.status(erro.status).json({ erro: erro.message });

  const informado = erro.status ?? erro.statusCode;
  const status = informado >= 400 && informado < 600 ? informado : 500;
  if (status >= 500) console.error(erro);
  res.status(status).json({ erro: 'Não foi possível concluir. Tente de novo.' });
}
