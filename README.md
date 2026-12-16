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
