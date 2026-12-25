import { eq } from 'drizzle-orm';
import { executar } from '../../db/executar.js';
import { usuarios } from '../../db/schema.js';

export function repoUsuarios(db) {
  return {
    async porEmail(email) {
      const [usuario] = await executar(db.select().from(usuarios).where(eq(usuarios.email, email)));
      return usuario ?? null;
    },
    async porId(id) {
      const [usuario] = await executar(db.select().from(usuarios).where(eq(usuarios.id, id)));
      return usuario ?? null;
    },
    async atualizar(id, mudancas) {
      const [usuario] = await executar(db.update(usuarios).set(mudancas).where(eq(usuarios.id, id)).returning());
      return usuario ?? null;
    },
    async criar(dados) {
      const [usuario] = await executar(db.insert(usuarios).values(dados).returning());
      return usuario;
    },
  };
}
