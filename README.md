# marxistAI

Base de dados local com busca full-text, estatísticas e figuras, contendo as
obras e referências de **Marx, Engels e Lenin** do
[Marxists Internet Archive](https://www.marxists.org) (marxists.org), nas
seções em **inglês** e **português**, mais o site e as skills do projeto.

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
- `chunks` — pedaços de ~600 palavras (legado; não usados pelo site).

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

# Exportar chunks em JSONL (opcional)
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

Páginas (em ambos os idiomas): home (com prévia interativa do Gapminder),
busca full-text com filtros, leitor (`/obra/[id]`), referências, estatísticas
socioeconômicas (7 figuras: renda × esperança de vida, IDH × renda,
escolaridade, gasto em saúde × longevidade, emprego por setor, sindicalização ×
negociação coletiva + parcela do trabalho e Gini), `/exemplos` + `/examples`
(galeria de peças feitas com a skill: panfleto A5, cartaz A3, figura 600 DPI,
carrossel 4:5, ficha de estudo e animação 9:16) e `/skill` (guia de instalação
e uso das skills, com prompt copiável, downloads públicos em `/skills/...` e a
seção recolhível **Sobre o acervo** com as 5 figuras bibliográficas). O
dicionário da interface fica em `web/lib/i18n.ts`.

Os indicadores sociais vêm de Gapminder, Our World in Data, PNUD, Banco
Mundial, OMS, ILO e OCDE; os dados ficam em `web/lib/indicators-data.json`,
gerados por `npm run fetch-indicators` (script `web/scripts/fetch-indicators.mjs`,
proveniência em `web/data/indicators/SOURCES.md`).

### Arquitetura

- **Neon Postgres** (Marketplace da Vercel) guarda `documents` (com coluna
  `tsvector` gerada + índice GIN, busca sem acento via `unaccent`), `chunks`
  e `refs`. Não há chat, RAG nem embeddings.
- **`web/scripts/sync.mjs`** lê um snapshot consistente do SQLite local
  (`../data/db/mia.db`) e faz upsert idempotente de documentos e chunks no
  Postgres, removendo linhas obsoletas.
- **`web/scripts/sync-skills.mjs`** espelha `skills/` em `web/public/skills/`
  para os downloads públicos do guia.

### Skills (`skills/`)

- **`skills/aesthetic-science/`** — cópia enxuta (~6 MB) da skill Aesthetic
  Science / Nature News & Views Style (do repo `nature-news-and-views-style`),
  usada como base visual, editorial e de vídeo. Inclui `SKILL.md`, scripts,
  assets e as 11 pranchas Nature; os exemplos pesados ficam no repo original.
- **`skills/marxistai/`** — skill nova do arquivo: pesquisa e citação no corpus,
  síntese comparativa, 5 figuras estilo Gapminder/Banco Mundial em estética
  Nature, design editorial PT/EN, vídeos explicativos 9:16 e 16:9, referências
  de coletivos/organizações, publicação, **W8 ensino interativo** (na IA onde a
  skill está instalada) e **W9 materiais** (panfletos, cartazes, carrosséis e
  fichas gerados na própria IA). Veja `skills/marxistai/SKILL.md` e
  `references/`.

Instalação: copie `skills/marxistai` e `skills/aesthetic-science` para o
diretório de skills do seu agente (ex.: `~/.config/opencode/skills/`) ou use o
prompt pronto em `skills/INSTALL_PROMPT.md` (também exibido com botão de copiar
em `/pt/skill` e `/en/skill` e servido em `/skills/INSTALL_PROMPT.md`). O prompt
instala pelo GitHub público e usa o espelho do site como alternativa.

### Rodando o site localmente

```powershell
cd web
npm install
vercel link --yes --project marxistai
vercel env pull .env.local

# sincronizar SQLite -> Neon
npm run sync

# atualizar downloads públicos após editar skills/
npm run sync-skills

npm run dev        # http://localhost:3000
npm run build      # build de produção
vercel --prod      # deploy de produção
```

Observações:

- `web/.env.local` e `web/.vercel/` ficam fora do Git (veja `web/.gitignore`).
- `npm run sync` pode ser repetido a qualquer momento (inclusive com o
  crawler rodando): ele lê um snapshot consistente e reenvia só o que mudou.
- `web/public/skills/` é gerado por `npm run sync-skills` e versionado para o
  deploy da Vercel (cujo root é `web/`) servir os downloads.
