const OBRIGATORIAS = ['SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'DATABASE_URL', 'JWT_SECRET', 'CODIGO_CONVITE'];

function inteiro(env, nome, padrao, minimo) {
  if (!env[nome]) return padrao;
  const valor = Number(env[nome]);
  if (!Number.isInteger(valor) || valor < minimo) {
    throw new Error(`${nome} precisa ser um número inteiro a partir de ${minimo}.`);
  }
  return valor;
}

export function carregarConfig(env = process.env) {
  const faltando = OBRIGATORIAS.filter((k) => !env[k]);
  if (faltando.length) throw new Error(`Faltam variáveis no .env: ${faltando.join(', ')}`);
  if (env.JWT_SECRET.length < 32) {
    throw new Error(`JWT_SECRET precisa ter pelo menos 32 caracteres (foram lidos ${env.JWT_SECRET.length}). O .env foi salvo?`);
  }

  if (!/^postgres(ql)?:\/\//.test(env.DATABASE_URL) || !URL.canParse(env.DATABASE_URL)) {
    throw new Error('DATABASE_URL inválida. Se a senha tiver símbolos como @, # ou /, troque por uma só com letras e números.');
  }

  return {
    porta: inteiro(env, 'PORT', 3000, 1),
    supabaseUrl: env.SUPABASE_URL,
    supabaseKey: env.SUPABASE_SECRET_KEY,
    databaseUrl: env.DATABASE_URL,
    bucket: env.SUPABASE_BUCKET || 'acervo-files',
    jwtSecret: env.JWT_SECRET,
    codigoConvite: env.CODIGO_CONVITE,
    maxMb: inteiro(env, 'MAX_MB', 50, 1),
    espacoGb: inteiro(env, 'ESPACO_GB', 1, 1),
    proxies: inteiro(env, 'TRUST_PROXY', 0, 0),
  };
}
