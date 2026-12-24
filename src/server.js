import { createClient } from '@supabase/supabase-js';
import { carregarConfig } from './config.js';
import { criarApp } from './app.js';
import { conectar } from './db/conexao.js';
import { monitorarSaude } from './lib/saude.js';
import { repoUsuarios } from './modules/auth/auth.repo.js';
import { repoArquivos } from './modules/files/files.repo.js';
import { storageSupabase } from './modules/files/files.storage.js';

const PRAZO_PARA_ENCERRAR = 10_000;

function desistir(mensagem) {
  console.error(mensagem);
  process.exit(1);
}

function lerConfig() {
  try {
    return carregarConfig();
  } catch (erro) {
    return desistir(`Configuração inválida: ${erro.message}`);
  }
}

const config = lerConfig();
const banco = conectar(config.databaseUrl);
const storage = storageSupabase(createClient(config.supabaseUrl, config.supabaseKey, {
  auth: { persistSession: false, autoRefreshToken: false },
}), config.bucket);

try {
  await banco.migrar();
  console.log('[banco] tabelas em dia');
} catch (erro) {
  // Sem as tabelas certas, é melhor não subir: o Render mantém a versão anterior no ar.
  desistir(`[banco] FALHA ao preparar as tabelas: ${(erro.cause ?? erro).message}`);
}

try {
  if (await storage.criarBucketSeFaltar()) console.log(`[storage] bucket "${config.bucket}" criado`);
} catch (erro) {
  console.error(`[storage] não foi possível criar o bucket: ${erro.message}`);
}

const saude = monitorarSaude({ banco: banco.verificar, storage: storage.verificar });

const app = criarApp({
  config,
  usuarios: repoUsuarios(banco.db),
  arquivos: repoArquivos(banco.db),
  storage,
  saude,
});

// No Express 5, falhas ao abrir a porta chegam neste callback.
const servidor = app.listen(config.porta, (erro) => {
  if (erro) desistir(erro.code === 'EADDRINUSE' ? `A porta ${config.porta} já está em uso.` : erro);
  console.log(`Acervo rodando em http://localhost:${config.porta}`);
  saude(); // registra no log se o banco e o storage respondem
});

// Termina os envios em andamento antes de sair (docker stop, Ctrl+C).
function encerrar() {
  servidor.close(async () => {
    await banco.encerrar().catch(() => {});
    process.exit(0);
  });
  setTimeout(() => process.exit(1), PRAZO_PARA_ENCERRAR).unref();
}
process.once('SIGTERM', encerrar);
process.once('SIGINT', encerrar);
