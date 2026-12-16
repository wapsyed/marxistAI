# marxistAI

Base de dados local, com busca full-text e pronta para RAG, contendo as obras e
referências de **Marx, Engels e Lenin** do [Marxists Internet Archive](https://www.marxists.org)
(marxists.org), nas seções em **inglês** e **português**.

O repositório guarda apenas o código. Os dados coletados (HTML bruto, banco
SQLite, exportações e logs) ficam em `data/` e **não são enviados ao GitHub**
(veja `.gitignore`).

## Escopo

| Idioma | Coleção | Página inicial |
|---|---|---|
| en | `archive/marx` (Marx & Engels) | https://www.marxists.org/archive/marx/index.htm |
| en | `archive/lenin` (Lenin) | https://www.marxists.org/archive/lenin/index.htm |
| pt | `portugues/marx` (Marx & Engels) | https://www.marxists.org/portugues/marx/index.htm |
| pt | `portugues/lenin` (Lenin) | https://www.marxists.org/portugues/lenin/index.htm |

- Apenas páginas HTML (`.htm`/`.html`). PDFs escaneados, EPUB/MOBI, áudio,
  imagens e páginas administrativas ficam de fora.
- Páginas de índice/navegação (listas de links, sumários, redirecionamentos)
  são usadas para descobrir links, mas não entram na base textual.

## Como funciona

```
mia/
  config.py    caminhos, seeds, regras de escopo e limites
  urls.py      normalização de URLs e classificação (idioma/coleção)
  fetch.py     cliente HTTP com retry/backoff e User-Agent identificado
  extract.py   decodificação, limpeza de boilerplate, metadados e links
  chunking.py  divisão em chunks por parágrafo (~600 palavras, com overlap)
  db.py        schema SQLite (páginas, documentos, FTS5, chunks)
  build.py     pipeline retomável: descobre → baixa → extrai → indexa
  query.py     busca full-text, estatísticas e exportação JSONL
  __main__.py  interface de linha de comando
```

### Banco (`data/db/mia.db`)

- `pages` — fila/registro de URLs (status `queued`/`done`/`error`), cache e metadados do crawl.
- `documents` — um registro por documento de conteúdo: `url`, `lang`, `collection`,
  `author` (`marx`, `engels`, `marx-engels`, `lenin`, `unknown`), `title`,
  `heading`, `year`, `source_info`, `body`, `word_count`, `content_hash`.
- `documents_fts` — índice FTS5 (`title`, `heading`, `body`) com
  `unicode61 remove_diacritics 2` (busca sem acento: `revolucao` acha `revolução`).
- `chunks` — pedaços de ~600 palavras prontos para RAG/embeddings.

Armazenamento em disco: HTML bruto em `data/raw/<lang>/<collection>/...`,
banco em `data/db/`, exportações em `data/export/`.

## Uso

Requisitos: Python 3.12+.

```powershell
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt

# Coleta completa (retomável; ~1 requisição/segundo, respeitando robots.txt)
.venv\Scripts\python.exe -m mia build

# Opções úteis
.venv\Scripts\python.exe -m mia build --limit 50          # baixa no máximo 50 páginas nesta execução
.venv\Scripts\python.exe -m mia build --refresh-errors    # reenfileira URLs que falharam
.venv\Scripts\python.exe -m mia build --max-pages 5000    # trava de segurança

# Busca
.venv\Scripts\python.exe -m mia search "luta de classes" --lang pt
.venv\Scripts\python.exe -m mia search "spectre communism" --author marx-engels --lang en
.venv\Scripts\python.exe -m mia search "acumulacao capital" --author marx --any

# Estatísticas
.venv\Scripts\python.exe -m mia stats

# Exportar chunks para pipelines de RAG (JSONL)
.venv\Scripts\python.exe -m mia export --lang pt

# Testes
.venv\Scripts\python.exe -m pytest -q
```

O `build` pode ser interrompido a qualquer momento (Ctrl+C): o estado fica no
próprio SQLite e a próxima execução continua da fila. O log fica em
`data/build.log`.

## Ética, limites e licenças

- **Politeness:** respeita `robots.txt` (Crawl-delay: 1) com atraso padrão de
  1 s entre requisições, User-Agent identificado, retries com backoff e cache
  local para não baixar a mesma página duas vezes.
- **Escopo:** apenas as quatro coleções acima; o acervo inteiro do MIA tem
  mais de 1 TB e o próprio arquivo desaconselha o download completo.
- **Licenças:** cada documento guarda `url` e `source_info` (créditos da
  transcrição). Boa parte do acervo é domínio público; material produzido pelo
  MIA é CC BY-SA e algumas traduções/edições têm direitos reservados. Use a
  base para pesquisa pessoal e não redistribua o dump coletado.

## Site (`web/`)

Aplicação **Next.js 16** publicada na Vercel (projeto `akc-lab/marxistai`),
bilíngue (`/pt` e `/en`, com `/` redirecionando para `/pt`), em paleta
vermelha + terrosa (vermelho, terracota, ocre, oliva, umber, areia). Tipografia:
Barlow Condensed (títulos), Inter (texto), JetBrains Mono (dados) e Source
Serif 4 (leitura).

Páginas (em ambos os idiomas): home, busca full-text com filtros, leitor
(`/obra/[id]`), referências, estatísticas com figuras no estilo Nature
(painéis a/b/c, rótulos diretos, legendas "Fig. n | …") e Chat RAG com
citações clicáveis. O dicionário da interface fica em `web/lib/i18n.ts`.

### Arquitetura

- **Neon Postgres + pgvector** (Marketplace da Vercel) guarda `documents`
  (com coluna `tsvector` gerada + índice GIN, busca sem acento via
  `unaccent`), `chunks` (com `embedding vector(1536)` e índice HNSW) e `refs`.
- **`web/scripts/sync.mjs`** lê um snapshot consistente do SQLite local
  (`../data/db/mia.db`) e faz upsert idempotente no Postgres, remove linhas
  obsoletas e gera embeddings apenas para chunks sem vetor.
- **Vercel AI Gateway** (autenticação por OIDC na Vercel ou
  `AI_GATEWAY_API_KEY` local): `openai/text-embedding-3-small` para os
  embeddings e `openai/gpt-4.1-mini` para o chat (configuráveis por
  `EMBED_MODEL` / `CHAT_MODEL`).
- **`/api/chat`** recupera até 7 trechos (busca vetorial; fallback lexical via
  full-text se os embeddings ainda não existirem), monta o contexto, chama o
  modelo com streaming e devolve as fontes citáveis `[1]`, `[2]`…
- Se o AI Gateway recusar a requisição (ex.: crédito gratuito exige cartão
  cadastrado), a rota responde com uma mensagem explicativa e a busca/leitor
  continuam funcionando normalmente.

### Rodando o site localmente

```powershell
cd web
npm install
vercel link --yes --project marxistai
vercel env pull .env.local

# sincronizar SQLite -> Neon (e gerar embeddings quando o Gateway estiver ativo)
npm run sync
# ou apenas documentos/chunks, sem embeddings:
node --env-file=.env.local scripts/sync.mjs --no-embeddings

npm run dev        # http://localhost:3000
npm run build      # build de produção
vercel --prod      # deploy de produção
```

Observações:

- `web/.env.local` e `web/.vercel/` ficam fora do Git (veja `web/.gitignore`).
- O `npm run sync` pode ser repetido a qualquer momento (inclusive com o
  crawler rodando): ele lê um snapshot consistente e reenvia só o que mudou.
- Para gerar os embeddings/ativar o chat é preciso que o time da Vercel tenha
  um cartão cadastrado no AI Gateway (crédito gratuito). Sem isso, o sync
  sincroniza normalmente e para nos embeddings; o chat mostra um aviso claro.
