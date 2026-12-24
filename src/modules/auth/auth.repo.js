import { conferir } from '../../lib/supabase.js';

export function repoUsuarios(db) {
  const tabela = () => db.from('usuarios');
  return {
    porEmail: async (email) => conferir(await tabela().select('*').eq('email', email).maybeSingle()),
    criar: async (usuario) => conferir(await tabela().insert(usuario).select().single()),
  };
}
