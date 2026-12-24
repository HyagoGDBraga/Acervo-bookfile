import { ErroDuplicado } from '../lib/erros.js';

const VIOLACAO_DE_UNICIDADE = '23505';

// O erro do Drizzle traz os valores da consulta (e-mail, hash da senha).
// Aqui fica só o erro do Postgres, para esses dados não irem para o log.
export async function executar(consulta) {
  try {
    return await consulta;
  } catch (erro) {
    const original = erro.cause ?? erro;
    if (original.code === VIOLACAO_DE_UNICIDADE) throw new ErroDuplicado('registro repetido');
    throw new Error(`Banco: ${original.message}`);
  }
}
