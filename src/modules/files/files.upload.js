import multer from 'multer';
import { ErroHttp } from '../../lib/erros.js';

// Lê o campo `arquivo` do formulário e traduz as falhas do multer.
export function receberArquivo(maxMb) {
  const receber = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxMb * 1024 * 1024, files: 1 },
    defParamCharset: 'utf8', // sem isso, acentos no nome chegam quebrados
  }).single('arquivo');

  return (req, res, next) => receber(req, res, (erro) => {
    if (!erro) return next();
    if (erro.code === 'LIMIT_FILE_SIZE') return next(new ErroHttp(413, `Arquivo maior que ${maxMb} MB.`));
    next(new ErroHttp(400, 'O envio chegou incompleto ou em formato errado. Tente de novo.'));
  });
}
