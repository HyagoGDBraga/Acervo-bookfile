import { readFileSync } from 'node:fs';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

export const PASTA_MIGRACOES = fileURLToPath(new URL('./migracoes', import.meta.url));
const CERTIFICADO = new URL('./prod-ca-2021.crt', import.meta.url); // CA oficial do Supabase
const TRAVA = 7_202_613; // número qualquer, só precisa ser sempre o mesmo

export function conectar(databaseUrl) {
  const url = new URL(databaseUrl);
  url.searchParams.delete('sslmode'); // no pg, ele anularia a opção ssl abaixo
  const local = ['localhost', '127.0.0.1'].includes(url.hostname);

  const pool = new pg.Pool({
    connectionString: url.href,
    ssl: local ? false : { ca: readFileSync(CERTIFICADO, 'utf8') },
    max: 5, // o plano grátis do Supabase aceita poucas conexões
    connectionTimeoutMillis: 10_000,
  });
  // Sem isto, a queda de uma conexão parada derrubaria o servidor.
  pool.on('error', (erro) => console.error(`[banco] conexão perdida: ${erro.message}`));

  return {
    db: drizzle(pool),
    verificar: () => pool.query('select 1'),
    encerrar: () => pool.end(),
    async migrar() {
      const cliente = await pool.connect();
      try {
        // Dois servidores iniciando juntos: o segundo espera o primeiro.
        // A trava vale só dentro da transação, para funcionar também no pooler da
        // porta 6543, onde uma trava de sessão ficaria presa no banco.
        await cliente.query('begin');
        await cliente.query(`select pg_advisory_xact_lock(${TRAVA})`);
        await migrate(drizzle(cliente), { migrationsFolder: PASTA_MIGRACOES });
        await cliente.query('commit');
      } finally {
        cliente.release(true); // fecha a conexão: se algo falhou, a transação é desfeita
      }
    },
  };
}
