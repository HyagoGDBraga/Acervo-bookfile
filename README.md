# Meu Acervo

Guarda e encontra materiais de aula por categoria e série.

## Como rodar (Node 22 ou mais novo)

1. Crie um projeto em https://supabase.com.
2. No painel, em Connect > Session pooler, copie a conexão do Postgres.
3. Copie `.env.example` para `.env` e preencha. As tabelas e o bucket são criados ao iniciar.
4. `npm install`
5. `npm run dev` e abra http://localhost:3000 (reinicia sozinho quando o código do servidor muda; `npm start` roda sem isso)
6. Clique em "Criar minha conta" e use o código de convite do `.env`.

Testes (não precisam do Supabase): `npm test`

## Rodar com Docker

O projeto já inclui o front-end estático no mesmo processo Express da API. O Docker
usa o `.env` do computador como configuração, sem copiar o arquivo para dentro da imagem.

1. Preencha o `.env` com as credenciais reais do Supabase.
2. Execute `docker compose up --build -d`.
3. Abra http://localhost:3000.

Comandos úteis:

```bash
docker compose ps
docker compose logs -f acervo
docker compose down
```

## Publicar no Render

O `render.yaml` descreve o serviço; o Render monta a imagem pelo `Dockerfile`.

1. Suba o projeto para um repositório privado no GitHub (o `.env` fica de fora).
2. No Render: New > Blueprint, escolha o repositório e preencha `SUPABASE_URL`,
   `SUPABASE_SECRET_KEY`, `DATABASE_URL` e `CODIGO_CONVITE`. O `JWT_SECRET` é gerado sozinho.
3. Não defina `PORT`: o Render já define.

No plano grátis, o serviço dorme após 15 minutos sem uso e leva cerca de 1 minuto
para acordar. A memória é de 512 MB e cada envio passa por ela, então evite muitos
arquivos grandes de várias pessoas ao mesmo tempo.

Para conferir se o limite de login conta por pessoa: erre a senha uma vez no Wi-Fi e
uma vez no 4G e compare o cabeçalho `X-RateLimit-Remaining` das respostas de
`/api/auth/login`. Os dois devem mostrar 29. Se o segundo mostrar 28, o IP lido é o de
um proxy: aumente `TRUST_PROXY` em 1 e repita.

## Instalar como aplicativo

Precisa do endereço com HTTPS (ou `localhost`). Os dados continuam no servidor.

- Computador e Android (Chrome ou Edge): botão "Instalar", ao lado de "Sair".
- iPhone e iPad: no Safari, Compartilhar > Adicionar à Tela de Início.

## Instalador para Windows

A pasta `desktop/` tem um aplicativo Electron que só abre o site do Render; não leva chaves nem arquivos.
Mudanças no site aparecem nele sozinhas. Gere outro instalador só se mudar algo em `desktop/` ou o endereço (em `main.js`):

```bash
cd desktop
npm install
npm run instalador   # cria desktop/dist/Instalar-Meu-Acervo.exe
```

## Estrutura

    src/
      server.js          liga o Supabase e abre a porta
      app.js             monta o Express (recebe as dependências)
      config.js          lê e confere o .env
      db/                tabelas (schema.js), conexão e migrações, com Drizzle
      lib/               erros e health-check
      middleware/        login (JWT) e tratamento de erros
      modules/auth/      cadastro e login
      modules/perfil/    foto, séries e disciplinas de cada professor
      modules/files/     arquivos, categorias e tipos aceitos
    public/              tela, sem etapa de build
      js/main.js         decide qual tela aparece
      js/api.js          toda conversa com o servidor
      js/formato.js      funções puras (tamanho, tipo, ordenação)
      js/telas/          login e acervo
      js/componentes/    lista, filtros, envio, edição, prévia, perfil, confirmação e avisos
      js/tema.js         cor e modo escolhidos no perfil
      css/               as cores de cada tema ficam em temas.css; o vidro do Violeta escuro, em vidro.css
      vendor/            bibliotecas que mostram .pptx e .docx
    test/

Em cada módulo de `src/modules/`: `routes` cuida do HTTP, `service` das regras,
`repo` do banco e `storage` dos arquivos.

## Mudar o banco

1. Altere `src/db/schema.js`.
2. Rode `npm run db:gerar -- --name descricao` e revise o SQL criado em `src/db/migracoes/`.
3. Reinicie o servidor: a migração é aplicada sozinha, uma única vez.

Nunca edite uma migração que já foi aplicada.

## API

| Método | Rota | O que faz |
|---|---|---|
| POST | /api/auth/cadastro | nome, email, senha, convite |
| POST | /api/auth/login | email, senha |
| GET | /api/arquivos?busca=&categoria=&serie=&disciplina= | lista |
| GET | /api/perfil | nome, foto, séries e disciplinas escolhidas |
| PATCH | /api/perfil | muda foto, séries ou disciplinas |
| GET | /api/arquivos/espaco | espaço usado por todos e limite do plano |
| GET | /api/arquivos/opcoes | categorias, séries, disciplinas, extensões e tamanho máximo |
| POST | /api/arquivos | upload (multipart, campo `arquivo`) |
| GET | /api/arquivos/:id/download | link temporário |
| GET | /api/arquivos/:id/previa | link temporário para ver sem baixar |
| PATCH | /api/arquivos/:id | muda nome, categoria, série ou disciplina |
| PATCH | /api/arquivos | muda categoria, série ou disciplina de vários (`ids`, até 200) |
| DELETE | /api/arquivos/:id | exclui |
| GET | /api/saude | servidor no ar, e se banco e storage respondem (sem login) |

`/api/saude` responde 200 enquanto o servidor estiver no ar, por exemplo
`{"ok":true,"banco":"ok","storage":"falha"}`. O motivo da falha aparece só no log do servidor.
O resultado vale por 30 segundos.

As categorias ficam em `src/modules/files/categorias.js`, as disciplinas em `src/modules/files/disciplinas.js` e os tipos aceitos em `src/modules/files/tipos.js`.

## Limites do plano grátis do Supabase (dezembro de 2026)

- 50 MB por arquivo. PowerPoints maiores precisam ser reduzidos (no PowerPoint: compactar imagens) ou salvos em PDF.
- 1 GB de armazenamento no total e 5 GB de tráfego. Se mudar de plano, ajuste `ESPACO_GB` para a tela mostrar o limite certo.
- O projeto pausa após 1 semana sem uso; reative pelo painel.
- Sem backup automático: mantenha os originais no computador.

## Publicar em outro lugar

Use HTTPS. Atrás de um proxy, configure `TRUST_PROXY=1` no `.env`, para o limite de tentativas de login contar por pessoa.
