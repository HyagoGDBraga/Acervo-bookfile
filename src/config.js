const OBRIGATORIAS = ['SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'JWT_SECRET', 'CODIGO_CONVITE'];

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
  if (env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET precisa ter pelo menos 32 caracteres.');

  return {
    porta: inteiro(env, 'PORT', 3000, 1),
    supabaseUrl: env.SUPABASE_URL,
    supabaseKey: env.SUPABASE_SECRET_KEY,
    bucket: env.SUPABASE_BUCKET || 'materiais',
    jwtSecret: env.JWT_SECRET,
    codigoConvite: env.CODIGO_CONVITE,
    maxMb: inteiro(env, 'MAX_MB', 50, 1),
    proxies: inteiro(env, 'TRUST_PROXY', 0, 0),
  };
}
