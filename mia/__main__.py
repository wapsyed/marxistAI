"""Command line interface: ``python -m mia <command>``."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from .config import DB_PATH
from .db import connect, init_db
from .query import database_stats, export_chunks_jsonl, search_documents


def _utf8_stdio() -> None:
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass


def cmd_build(args: argparse.Namespace) -> int:
    from .build import build

    summary = build(
        delay=args.delay,
        limit=args.limit,
        refresh_errors=args.refresh_errors,
        verbose=args.verbose,
        max_pages=args.max_pages,
    )
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0


def cmd_search(args: argparse.Namespace) -> int:
    conn = connect(Path(DB_PATH))
    init_db(conn)
    rows = search_documents(
        conn,
        args.query,
        lang=args.lang,
        author=args.author,
        limit=args.limit,
        raw=args.raw,
        any_term=args.any,
    )
    if not rows:
        print("Nenhum resultado.")
        return 1
    for i, r in enumerate(rows, 1):
        year = f" ({r['year']})" if r["year"] else ""
        print(f"\n[{i}] {r['title']}{year}")
        print(f"    autor={r['author']} | idioma={r['lang']} | {r['word_count']} palavras | score={-r['rank']:.3f}")
        print(f"    {r['url']}")
        if r.get("snip"):
            snip = " ".join(r["snip"].split())
            print(f"    … {snip} …")
    return 0


def cmd_stats(args: argparse.Namespace) -> int:
    db_path = Path(DB_PATH)
    conn = connect(db_path)
    init_db(conn)
    stats = database_stats(conn, db_path)
    if args.json:
        print(json.dumps(stats, ensure_ascii=False, indent=2))
        return 0
    print(f"Banco: {stats['db_path']} ({stats['db_size']})  |  cache bruto: {stats['raw_size']}")
    print(f"Documentos: {stats['documents']}  |  chunks: {stats['chunks']}  |  palavras: {stats['words']:,}")
    print(f"Anos: {stats['year_min']}–{stats['year_max']}")
    print("\nPáginas por status:")
    for k, v in sorted(stats["pages"].items()):
        print(f"  {k:<8} {v}")
    print("\nPor idioma:")
    for k, v in sorted(stats["by_lang"].items()):
        print(f"  {k:<4} {v['documents']:>6} docs  {v['words']:>10,} palavras")
    print("\nPor autor:")
    for k, v in stats["by_author"].items():
        print(f"  {k:<12} {v['documents']:>6} docs  {v['words']:>10,} palavras")
    print("\nPor coleção:")
    for k, v in stats["by_collection"].items():
        print(f"  {k:<18} {v['documents']:>6} docs  {v['words']:>10,} palavras")
    return 0


def cmd_export(args: argparse.Namespace) -> int:
    conn = connect(Path(DB_PATH))
    init_db(conn)
    out = Path(args.out) if args.out else None
    path, count = export_chunks_jsonl(conn, out, lang=args.lang, author=args.author)
    print(f"{count} chunks exportados para {path}")
    return 0


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(prog="mia", description="Corpus Marx/Engels/Lenin do marxists.org")
    sub = p.add_subparsers(dest="command", required=True)

    b = sub.add_parser("build", help="coleta, extrai e indexa (retomável)")
    b.add_argument("--delay", type=float, default=1.0, help="segundos entre requisições (padrão: 1.0)")
    b.add_argument("--limit", type=int, default=None, help="máximo de páginas baixadas nesta execução")
    b.add_argument("--max-pages", type=int, default=None, help="limite total de URLs enfileiradas (segurança)")
    b.add_argument("--refresh-errors", action="store_true", help="reenfileirar URLs que falharam")
    b.add_argument("--verbose", action="store_true")
    b.set_defaults(func=cmd_build)

    s = sub.add_parser("search", help="busca full-text")
    s.add_argument("query", nargs="+")
    s.add_argument("--lang", choices=["en", "pt"])
    s.add_argument("--author", choices=["marx", "engels", "marx-engels", "lenin", "unknown"])
    s.add_argument("--limit", type=int, default=8)
    s.add_argument("--raw", action="store_true", help="passar a consulta direto para a sintaxe FTS5")
    s.add_argument("--any", action="store_true", help="qualquer termo (OR) em vez de todos (AND)")
    s.set_defaults(func=cmd_search)

    t = sub.add_parser("stats", help="estatísticas do corpus")
    t.add_argument("--json", action="store_true")
    t.set_defaults(func=cmd_stats)

    e = sub.add_parser("export", help="exportar chunks para RAG (JSONL)")
    e.add_argument("--out", default=None)
    e.add_argument("--lang", choices=["en", "pt"])
    e.add_argument("--author", choices=["marx", "engels", "marx-engels", "lenin", "unknown"])
    e.set_defaults(func=cmd_export)
    return p


def main(argv: list[str] | None = None) -> int:
    _utf8_stdio()
    parser = build_parser()
    args = parser.parse_args(argv)
    if args.command == "search":
        args.query = " ".join(args.query)
    return args.func(args)


if __name__ == "__main__":
    raise SystemExit(main())
