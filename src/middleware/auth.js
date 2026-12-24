import jwt from 'jsonwebtoken';
import { ErroHttp } from '../lib/erros.js';

export function exigirLogin(segredo) {
  return (req, res, next) => {
    const [tipo, token] = (req.headers.authorization || '').split(' ');
    if (tipo !== 'Bearer' || !token) throw new ErroHttp(401, 'Faça login.');
    try {
      req.usuarioId = jwt.verify(token, segredo, { algorithms: ['HS256'] }).sub;
    } catch {
      throw new ErroHttp(401, 'Sessão expirada. Entre de novo.');
    }
    next();
  };
}
