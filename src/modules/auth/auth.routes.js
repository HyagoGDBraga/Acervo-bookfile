import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';

export function rotasAuth(servico) {
  const rotas = Router();
  rotas.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    skipSuccessfulRequests: true, // só as tentativas que falham contam
    message: { erro: 'Muitas tentativas. Espere 15 minutos.' },
  }));

  rotas.post('/cadastro', async (req, res) => {
    res.status(201).json(await servico.cadastrar(req.body));
  });

  rotas.post('/login', async (req, res) => {
    res.json(await servico.entrar(req.body));
  });

  return rotas;
}
