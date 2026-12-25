import { Router } from 'express';

export function rotasPerfil(servico) {
  const rotas = Router();
  rotas.get('/', async (req, res) => { res.json(await servico.ver(req.usuarioId)); });
  rotas.patch('/', async (req, res) => { res.json(await servico.alterar(req.usuarioId, req.body)); });
  return rotas;
}
