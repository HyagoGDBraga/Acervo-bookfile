import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ErroDuplicado, ErroHttp } from '../../lib/erros.js';

const CUSTO_BCRYPT = 12;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function lerCredenciais(dados) {
  const email = String(dados.email || '').trim().toLowerCase();
  const senha = String(dados.senha || '');
  if (!EMAIL.test(email)) throw new ErroHttp(400, 'E-mail inválido.');
  // O bcrypt ignora tudo depois de 72 bytes.
  if (senha.length < 8 || Buffer.byteLength(senha) > 72) {
    throw new ErroHttp(400, 'A senha precisa ter de 8 a 72 caracteres.');
  }
  return { email, senha };
}

export function servicoAuth({ config, usuarios }) {
  // Comparado quando o e-mail não existe, para a resposta demorar o mesmo
  // e não revelar quem tem cadastro.
  const hashFalso = bcrypt.hash('senha que ninguém usa', CUSTO_BCRYPT);

  const abrirSessao = (usuario) => ({
    token: jwt.sign({ sub: usuario.id }, config.jwtSecret, { algorithm: 'HS256', expiresIn: '7d' }),
    nome: usuario.nome,
  });

  return {
    async cadastrar(dados = {}) {
      if (dados.convite !== config.codigoConvite) throw new ErroHttp(403, 'Código de convite errado.');
      const { email, senha } = lerCredenciais(dados);
      const nome = String(dados.nome || '').trim().slice(0, 80) || email.split('@')[0];
      const jaExiste = () => new ErroHttp(409, 'Esse e-mail já tem cadastro.');

      if (await usuarios.porEmail(email)) throw jaExiste();
      try {
        const senha_hash = await bcrypt.hash(senha, CUSTO_BCRYPT);
        return abrirSessao(await usuarios.criar({ nome, email, senha_hash }));
      } catch (erro) {
        // Dois cadastros ao mesmo tempo: o banco barra o segundo.
        throw erro instanceof ErroDuplicado ? jaExiste() : erro;
      }
    },

    async entrar(dados = {}) {
      const { email, senha } = lerCredenciais(dados);
      const usuario = await usuarios.porEmail(email);
      const confere = await bcrypt.compare(senha, usuario?.senha_hash ?? (await hashFalso));
      if (!usuario || !confere) throw new ErroHttp(401, 'E-mail ou senha incorretos.');
      return abrirSessao(usuario);
    },
  };
}
