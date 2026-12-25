import express from 'express';
import helmet from 'helmet';
import { fileURLToPath } from 'node:url';
import { ErroHttp } from './lib/erros.js';
import { exigirLogin } from './middleware/auth.js';
import { tratarErros } from './middleware/errors.js';
import { rotasAuth } from './modules/auth/auth.routes.js';
import { servicoAuth } from './modules/auth/auth.service.js';
import { rotasArquivos } from './modules/files/files.routes.js';
import { servicoArquivos } from './modules/files/files.service.js';
import { rotasPerfil } from './modules/perfil/perfil.routes.js';
import { servicoPerfil } from './modules/perfil/perfil.service.js';

const PUBLIC = fileURLToPath(new URL('../public', import.meta.url));

// As dependências entram por parâmetro: os testes trocam o Supabase por memória.
export function criarApp({ config, usuarios, arquivos, storage, saude = async () => ({}) }) {
  const app = express();
  app.set('trust proxy', config.proxies ?? 0);

  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        upgradeInsecureRequests: null,
        // A prévia baixa o arquivo do Supabase e mostra a partir da memória (blob:).
        connectSrc: ["'self'", ...(config.supabaseUrl ? [new URL(config.supabaseUrl).origin] : [])],
        imgSrc: ["'self'", 'data:', 'blob:'],
        frameSrc: ['blob:'],
        mediaSrc: ["'self'", 'blob:'], // áudio e vídeo dentro dos slides
      },
    },
  }));
  // A foto do perfil não cabe no limite geral; só quem está logado pode mandar mais.
  app.use('/api/perfil', exigirLogin(config.jwtSecret), express.json({ limit: '150kb' }), rotasPerfil(servicoPerfil({ usuarios })));
  app.use(express.json({ limit: '10kb' }));
  app.use(express.static(PUBLIC));

  // Sempre 200 com o servidor no ar: reiniciar não conserta uma queda do Supabase.
  app.get('/api/saude', async (req, res) => res.json({ ok: true, ...(await saude()) }));
  app.use('/api/auth', rotasAuth(servicoAuth({ config, usuarios })));
  app.use(
    '/api/arquivos',
    exigirLogin(config.jwtSecret),
    rotasArquivos({ servico: servicoArquivos({ arquivos, storage, usuarios, espacoGb: config.espacoGb }), maxMb: config.maxMb }),
  );
  app.use('/api', () => { throw new ErroHttp(404, 'Rota não encontrada.'); });

  app.use(tratarErros);
  return app;
}
