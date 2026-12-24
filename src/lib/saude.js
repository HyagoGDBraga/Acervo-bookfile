const PRAZO = 3000; // o Render desiste do health-check em 5 s
const VALIDADE = 30_000; // evita uma consulta ao Supabase por requisição

const comPrazo = (promessa, prazo) => {
  let relogio;
  const limite = new Promise((_, recusar) => {
    relogio = setTimeout(() => recusar(new Error(`sem resposta em ${prazo / 1000} s`)), prazo);
  });
  return Promise.race([promessa, limite]).finally(() => clearTimeout(relogio));
};

// Recebe { nome: função que lança se a dependência falhar } e devolve uma função
// que informa { nome: 'ok' | 'falha' }. O motivo vai só para o log, e só quando muda.
export function monitorarSaude(checagens, { log = console, prazo = PRAZO, validade = VALIDADE } = {}) {
  const motivos = {};
  let ultima;
  let feitaEm = 0;

  const checar = async (nome) => {
    let motivo = null;
    try {
      await comPrazo(checagens[nome](), prazo);
    } catch (erro) {
      motivo = erro.message;
    }
    if (motivo !== motivos[nome]) {
      if (motivo) log.error(`[saúde] ${nome}: FALHA - ${motivo}`);
      else log.log(`[saúde] ${nome}: conectado`);
      motivos[nome] = motivo;
    }
    return [nome, motivo ? 'falha' : 'ok'];
  };

  return () => {
    if (!ultima || Date.now() - feitaEm > validade) {
      feitaEm = Date.now();
      ultima = Promise.all(Object.keys(checagens).map(checar)).then(Object.fromEntries);
    }
    return ultima;
  };
}
