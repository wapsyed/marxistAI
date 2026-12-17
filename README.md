# marxistAI

**MarxistAI — IA para a classe trabalhadora · AI for the Working Class**

Arquivo digital com busca full-text, leitor, catálogo, estatísticas e figuras sobre
as obras de **Marx, Engels e Lenin** do [Marxists Internet Archive](https://www.marxists.org)
(marxists.org), nas seções em **inglês** e **português**, mais o site estático e as
skills do projeto.

**Site oficial (GitHub Pages):** https://wapsyed.github.io/marxistAI/
**Espelho (Vercel):** https://marxistai.vercel.app
**Repositório:** https://github.com/wapsyed/marxistAI (público — faça fork e publique o seu)

## Origem e experiência · Origin and experience

**Português.** Este projeto foi pensado e muitos destes materiais foram testados nas
ruas e nas redes sociais durante a virada histórica contra Bolsonaro nas eleições
brasileiras de 2026. A experiência mostrou que essas abordagens funcionam muito bem:
linguagem direta, dados verificáveis, figuras claras e materiais prontos para circular.
Tudo aqui é baseado em experiência concreta. A IA marxista foi concebida por
**Wasim A. Prates-Syed**, mas só foi possível com a colaboração de pesquisadores e
militantes de esquerda — marxistas ou não — com o mesmo objetivo: derrotar a
extrema-direita e suscitar mais debates sobre o papel do trabalhador no governo e do
governo para o trabalhador.

![Do tema ao kit: 1. O tema surge (conta de água e posto de saúde); 2. IA + Acervo Auditável (acervo clássico e dados oficiais); 3. Kit para Militar na Rua e nas Redes (dossiê auditável, vídeo 9:16 e carrossel, panfleto, cartaz, abordagem e plano de ação).](web/public/figures/kit-para-militar.jpg)

**English.** This project was conceived and many of these materials were tested in the
streets and on social media during the historic turn against Bolsonaro in the 2026
Brazilian elections. The experience showed that these approaches work very well:
direct language, verifiable data, clear figures and materials ready to circulate.
Everything here is grounded in concrete experience. The Marxist AI was conceived by
**Wasim A. Prates-Syed**, but it was only possible with the collaboration of
researchers and left-wing militants — Marxist or not — with the same goal: defeating
the far right and opening more debate about the role of the worker in government and
of government for the worker.

![From topic to kit: 1. An issue emerges (water bill and health clinic); 2. AI + Auditable Archive (classic archive and official data); 3. Organizing Kit for Streets & Social Media (auditable dossier, 9:16 video and carousel, pamphlet, poster, outreach and action plan).](web/public/figures/kit-para-militar-en.jpg)

## Escopo do corpus

| Idioma | Coleção | Página inicial |
|---|---|---|
| en | `archive/marx` (Marx & Engels) | https://www.marxists.org/archive/marx/index.htm |
| en | `archive/lenin` (Lenin) | https://www.marxists.org/archive/lenin/index.htm |
| pt | `portugues/marx` (Marx & Engels) | https://www.marxists.org/portugues/marx/index.htm |
| pt | `portugues/lenin` (Lenin) | https://www.marxists.org/portugues/lenin/index.htm |

- Apenas páginas HTML (`.htm`/`.html`). PDFs escaneados, EPUB/MOBI, áudio, imagens e
  páginas administrativas ficam de fora.
- Páginas de índice/navegação (listas de links, sumários, redirecionamentos) são
  usadas para descobrir links, mas não entram na base textual.
- Snapshot atual: **22.272 documentos**, **21,1 milhões de palavras**, 2 idiomas,
  autores `marx`, `engels`, `marx-engels`, `lenin` e um pequeno bucket `unknown`.

## Como funciona

```
mia/                  crawler Python (SQLite local)
  config.py           caminhos, seeds, regras de escopo e limites
  urls.py             normalização de URLs e classificação (idioma/coleção)
  fetch.py            cliente HTTP com retry/backoff e User-Agent identificado
  extract.py          decodificação, limpeza de boilerplate, metadados e links
  chunking.py         divisão em chunks por parágrafo (~600 palavras, com overlap)
  db.py               schema SQLite (páginas, documentos, FTS5, chunks)
  build.py            pipeline retomável: descobre → baixa → extrai → indexa
  query.py            busca full-text, estatísticas e exportação JSONL
  __main__.py         interface de linha de comando
```

O banco local `data/db/mia.db` (SQLite + FTS5, ~437 MB) e o cache HTML em `data/raw/`
**não vão para o Git** (veja `.gitignore`). O que vai para o repositório é o corpus
exportado em arquivos estáticos individuais (um por documento, todos bem abaixo de
100 MB) — veja a seção do site.

### Uso do crawler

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

# Estatísticas / testes
.venv\Scripts\python.exe -m mia stats
.venv\Scripts\python.exe -m pytest -q
```

O `build` pode ser interrompido a qualquer momento (Ctrl+C): o estado fica no próprio
SQLite e a próxima execução continua da fila. O log fica em `data/build.log`.

## Site estático (`web/`)

Aplicação **Next.js 16** com exportação estática (`output: 'export'`,
`trailingSlash: true`) publicada oficialmente no **GitHub Pages** em
https://wapsyed.github.io/marxistAI/ (subpasta `basePath: /marxistAI`) e espelhada na
Vercel (raiz do domínio). Bilíngue (`/pt` e `/en`, com `/` redirecionando para `/pt`),
em paleta vermelha + terrosa. Tipografia: Barlow Condensed (títulos), Inter (texto),
JetBrains Mono (dados) e Source Serif 4 (leitura). Não há banco de dados nem segredo
em tempo de build ou execução: tudo é gerado a partir de arquivos versionados.

### Páginas (PT/EN)

- **Home** (`/pt`, `/en`): busca, KPIs do acervo, prévia interativa do Gapminder,
  obras em destaque, autores, faixa da skill.
- **Referências & acervo** (`/referencias`): catálogo completo e busca full-text em
  todos os autores e fontes. Busca no cliente com **Pagefind** (índice estático,
  sem acento: `revolucao` acha `revolução`) e filtros por autor, fonte, idioma, coleção
  e ano; sem termo de busca, explora o catálogo com os mesmos filtros. Inclui os
  cartões “Para ler mais” (Oxfam, ILOSTAT, OCDE/AIAS ICTWSS, WID, DIEESE, EPI).
  `/busca` redireciona para cá mantendo a query.
- **Leitor** (`/obra/?id=<id>`): metadados, créditos, texto integral e obras
  relacionadas, carregados do arquivo JSON do documento. URLs antigas `/obra/<id>`
  continuam funcionando via stubs de redirecionamento.
- **Estatísticas** (`/estatisticas`): 7 figuras socioeconômicas (renda × esperança
  de vida, IDH × renda, escolaridade, gasto em saúde × longevidade, emprego por setor,
  sindicalização × negociação coletiva + parcela do trabalho, Gini), com 3 gráficos de
  bolhas interativos, cartões “Para ler mais” e bloco de fontes e método.
- **Exemplos** (`/pt/exemplos`, `/en/examples`): galeria de peças feitas com a skill.
- **Skill** (`/skill`): guia de instalação, prompt copiável, downloads públicos em
  `/skills/...` e a seção recolhível **Sobre o acervo** com as 5 figuras bibliográficas.

Os indicadores sociais vêm de Gapminder, Our World in Data, PNUD, Banco Mundial, OMS,
ILO e OCDE; os dados ficam em `web/lib/indicators-data.json`, gerados por
`npm run fetch-indicators` (`web/scripts/fetch-indicators.mjs`, proveniência em
`web/data/indicators/SOURCES.md`).

### Dados estáticos do corpus

- `web/public/corpus/docs/<bucket>/<id>.json` — **um arquivo por texto/obra** (corpo +
  metadados + `source`, o domínio de origem; hoje `marxists.org`). O maior tem ~425 KB.
- `web/public/corpus/catalog.json` — catálogo compacto para navegar sem busca.
- `web/data/corpus-stats.json` — totais, facetas (autores, fontes, idiomas, coleções)
  e dados das figuras do acervo.

Tudo isso é gerado a partir do SQLite local por `npm run export-corpus`
(`web/scripts/export-corpus.mjs`) e **versionado no Git**. Para compilar textos de
outras fontes, basta inseri-los no SQLite com `author`/`collection` próprios: a fonte
é derivada da URL e vira uma nova faceta automaticamente.

### Busca e build estático

`npm run build` roda `next build` e depois `web/scripts/build-static.mjs`, que:

1. gera uma página HTML estática por documento em `out/<locale>/obra/<id>/index.html`
   (a versão PT carrega o texto e os metadados de filtro que o Pagefind indexa e
   redireciona para o leitor; a EN é um stub mínimo);
2. copia os payloads RSC do segmento `[locale]` para o formato que o Next pede no
   cliente;
3. roda o **Pagefind** e grava o índice em `out/pagefind/` (~87 MB, fatiado).

O site final fica em `out/` (~400 MB, bem abaixo do limite de 1 GB do GitHub Pages).

### GitHub Pages (site oficial) e forks

O workflow `.github/workflows/pages.yml` roda a cada push em `main` (ou manualmente)
e publica `web/out` no GitHub Pages com `NEXT_PUBLIC_BASE_PATH=/marxistAI`.
Para fazer fork e publicar o seu:

1. Faça fork do repositório no GitHub.
2. Em **Settings → Pages**, escolha **Source: GitHub Actions**.
3. (Opcional) ajuste `NEXT_PUBLIC_BASE_PATH` no workflow se o nome do seu repositório
   não for `marxistAI` (ex.: `/meu-repo`), e `NEXT_PUBLIC_SITE_URL`.
4. Faça push em `main` — o endereço fica `https://<seu-usuario>.github.io/<repo>/`.

Não é preciso configurar banco, segredos nem Vercel. A Vercel é apenas um espelho
opcional: o mesmo repositório compila sem `NEXT_PUBLIC_BASE_PATH` e serve na raiz
(`web/vercel.json` usa `framework: null` + `outputDirectory: "out"` para publicar os
arquivos gerados pelo `build-static`; pelo CLI, use `vercel --prod --yes --archive=tgz`
por causa do limite de arquivos do upload).

### Rodando localmente

```powershell
cd web
npm install
npm run dev              # http://localhost:3000 (busca Pagefind só existe após o build)
$env:NEXT_PUBLIC_BASE_PATH='/marxistAI'; npm run build   # gera out/ + índice de busca
```

Depois é só servir `out/` (para simular o Pages, coloque-o em uma pasta `marxistAI/`
e sirva a pasta pai em http://localhost:3000/marxistAI/).

Para atualizar o corpus a partir do SQLite local:

```powershell
cd web
npm run export-corpus    # public/corpus + data/corpus-stats.json
npm run sync-skills      # espelha skills/ em public/skills e lib/install-prompt.ts
npm run build
```

### Skills (`skills/`)

- **`skills/aesthetic-science/`** — cópia enxuta (~6 MB) da skill Aesthetic
  Science / Nature News & Views Style, usada como base visual, editorial e de vídeo.
- **`skills/marxistai/`** — skill do arquivo: pesquisa e citação no corpus, síntese
  comparativa, figuras, design editorial PT/EN, vídeos explicativos 9:16 e 16:9 (modo 5E Cartaz Cinético Construtivista por padrão; só narração, sem música de fundo),
  referências e catálogo, publicação, **W8 ensino interativo** (na IA onde a skill
  está instalada) e **W9 materiais** (panfletos, cartazes, carrosséis e fichas gerados
  na própria IA). Veja `skills/marxistai/SKILL.md` e `references/`.

**Instalação em 1 passo:** copie o prompt em `/pt/skill` (ou `/en/skill`, ou
`skills/INSTALL_PROMPT.md`, também servido em `/skills/INSTALL_PROMPT.md`), cole na sua
IA e envie. A própria IA baixa o repositório público, copia as duas skills para o
diretório do agente, confere os arquivos e confirma — o usuário não precisa rodar
comandos nem baixar nada. Se o GitHub falhar, o prompt manda a IA usar o espelho do
site (`wapsyed.github.io/marxistAI/skills/...`).

**One-step install:** copy the prompt at `/pt/skill` (or `/en/skill`, or
`skills/INSTALL_PROMPT.md`), paste it into your AI and send it. The AI itself downloads
the public repository, copies both skills into your agent's skills directory, verifies
the files and confirms — no commands or manual downloads needed. The manual path
(downloading the folders `skills/marxistai` and `skills/aesthetic-science` yourself)
is kept as a collapsible fallback on the Skill page.

## Ética, limites e licenças

- **Politeness:** respeita `robots.txt` (Crawl-delay: 1) com atraso padrão de 1 s
  entre requisições, User-Agent identificado, retries com backoff e cache local.
- **Escopo:** apenas as quatro coleções acima; o acervo inteiro do MIA tem mais de
  1 TB e o próprio arquivo desaconselha o download completo.
- **Licenças:** cada documento guarda `url` e `source_info` (créditos da transcrição).
  Boa parte do acervo é domínio público; material produzido pelo MIA é CC BY-SA e
  algumas traduções/edições têm direitos reservados. O site credita o marxists.org em
  cada obra e mantém o link para a fonte original.
