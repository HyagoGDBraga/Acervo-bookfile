import { createClient } from '@supabase/supabase-js';
import { carregarConfig } from './config.js';
import { criarApp } from './app.js';
import { repoUsuarios } from './modules/auth/auth.repo.js';
import { repoArquivos } from './modules/files/files.repo.js';
import { storageSupabase } from './modules/files/files.storage.js';

const PRAZO_PARA_ENCERRAR = 10_000;

const config = carregarConfig();
const db = createClient(config.supabaseUrl, config.supabaseKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const app = criarApp({
  config,
  usuarios: repoUsuarios(db),
  arquivos: repoArquivos(db),
  storage: storageSupabase(db, config.bucket),
});

// No Express 5, falhas ao abrir a porta chegam neste callback.
const servidor = app.listen(config.porta, (erro) => {
  if (erro) {
    console.error(erro.code === 'EADDRINUSE' ? `A porta ${config.porta} já está em uso.` : erro);
    process.exit(1);
  }
  console.log(`Acervo rodando em http://localhost:${config.porta}`);
});

// Termina os envios em andamento antes de sair (docker stop, Ctrl+C).
function encerrar() {
  servidor.close(() => process.exit(0));
  setTimeout(() => process.exit(1), PRAZO_PARA_ENCERRAR).unref();
}
process.once('SIGTERM', encerrar);
process.once('SIGINT', encerrar);
