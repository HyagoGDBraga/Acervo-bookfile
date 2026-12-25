import { Router } from 'express';
import { CATEGORIAS, SERIES } from './categorias.js';
import { DISCIPLINAS } from './disciplinas.js';
import { receberArquivo } from './files.upload.js';
import { EXTENSOES } from './tipos.js';

export function rotasArquivos({ servico, maxMb }) {
  const rotas = Router();

  rotas.get('/opcoes', (req, res) => {
    res.json({ categorias: CATEGORIAS, series: SERIES, disciplinas: DISCIPLINAS, extensoes: EXTENSOES, maxMb });
  });

  rotas.get('/espaco', async (req, res) => {
    res.json(await servico.espaco());
  });

  rotas.get('/', async (req, res) => {
    res.json(await servico.listar(req.usuarioId, req.query));
  });

  rotas.post('/', receberArquivo(maxMb), async (req, res) => {
    res.status(201).json(await servico.guardar(req.usuarioId, req.file, req.body));
  });

  rotas.get('/:id/download', async (req, res) => {
    res.json({ url: await servico.linkDownload(req.usuarioId, req.params.id) });
  });

  rotas.get('/:id/previa', async (req, res) => {
    res.json({ url: await servico.linkPrevia(req.usuarioId, req.params.id) });
  });

  rotas.patch('/', async (req, res) => {
    res.json(await servico.alterarVarios(req.usuarioId, req.body));
  });

  rotas.patch('/:id', async (req, res) => {
    res.json(await servico.alterar(req.usuarioId, req.params.id, req.body));
  });

  rotas.delete('/:id', async (req, res) => {
    await servico.excluir(req.usuarioId, req.params.id);
    res.status(204).end();
  });

  return rotas;
}
