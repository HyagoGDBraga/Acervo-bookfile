import { bigint, index, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';

// Depois de mudar algo aqui, rode `npm run db:gerar` para criar a migração.
// RLS ligado e sem políticas: a API pública do Supabase não lê estas tabelas.

const criadoEm = () => timestamp({ withTimezone: true }).notNull().defaultNow();

export const usuarios = pgTable('usuarios', {
  id: uuid().primaryKey().defaultRandom(),
  nome: text().notNull(),
  email: text().notNull().unique(),
  senha_hash: text().notNull(),
  foto: text(), // data URL pequena, já reduzida pelo navegador
  series: text().array(), // null = ainda não escolheu; vale o padrão
  disciplinas: text().array(),
  criado_em: criadoEm(),
}).enableRLS();

export const arquivos = pgTable('arquivos', {
  id: uuid().primaryKey().defaultRandom(),
  usuario_id: uuid().notNull().references(() => usuarios.id, { onDelete: 'cascade' }),
  nome: text().notNull(),
  nome_busca: text().notNull(),
  categoria: text().notNull(),
  serie: text().notNull(),
  disciplina: text().notNull().default('Sem disciplina'),
  tamanho: bigint({ mode: 'number' }).notNull(),
  hash: text().notNull(),
  caminho: text().notNull().unique(),
  criado_em: criadoEm(),
}, (t) => [
  unique('arquivos_usuario_hash').on(t.usuario_id, t.hash),
  index('arquivos_usuario_idx').on(t.usuario_id, t.criado_em.desc().nullsFirst()),
]).enableRLS();
