import { ErroDuplicado } from './erros.js';

const VIOLACAO_DE_UNICIDADE = '23505';

// O Supabase devolve { data, error } em vez de lançar; aqui o erro vira exceção.
export function conferir({ data, error }) {
  if (!error) return data;
  if (error.code === VIOLACAO_DE_UNICIDADE) throw new ErroDuplicado(error.message);
  throw new Error(error.message, { cause: error });
}
