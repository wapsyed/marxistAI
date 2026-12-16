"""Paragraph-aware chunking for retrieval-augmented generation (RAG)."""

from __future__ import annotations

from dataclasses import dataclass

from .config import CHUNK_MAX_WORDS, CHUNK_TARGET_WORDS


@dataclass
class Chunk:
    seq: int
    text: str
    char_start: int
    char_end: int
    token_estimate: int


def chunk_text(
    text: str,
    target_words: int = CHUNK_TARGET_WORDS,
    max_words: int = CHUNK_MAX_WORDS,
) -> list[Chunk]:
    """Split ``text`` (paragraphs separated by blank lines) into chunks.

    Consecutive paragraphs are accumulated up to ``target_words``. When a new
    paragraph would overflow ``max_words`` the current chunk is emitted and
    the next chunk starts with the last paragraph repeated as overlap so
    sentences spanning a boundary keep their context.
    """
    if not text or not text.strip():
        return []

    blocks: list[tuple[int, int, str]] = []
    pos = 0
    for raw in text.split("\n\n"):
        start = pos
        end = start + len(raw)
        pos = end + 2
        block = raw.strip()
        if block:
            blocks.append((start, end, block))

    chunks: list[Chunk] = []
    current: list[tuple[int, int, str]] = []
    current_words = 0

    def emit() -> None:
        nonlocal current, current_words
        if not current:
            return
        text_out = "\n\n".join(b[2] for b in current)
        chunks.append(
            Chunk(
                seq=len(chunks),
                text=text_out,
                char_start=current[0][0],
                char_end=current[-1][1],
                token_estimate=int(len(text_out.split()) * 1.35),
            )
        )
        # Overlap: start next chunk with the last paragraph (if it is small
        # enough), otherwise start fresh.
        last = current[-1]
        current_words = len(last[2].split())
        current = [last] if current_words < target_words * 0.6 else []

    for block in blocks:
        words = len(block[2].split())
        if current and current_words + words > target_words:
            emit()
            if current and current[0] is block:
                continue  # block already placed as overlap
            if current_words + words > max_words:
                # The overlap plus this block is too big: flush overlap as its
                # own chunk only if needed; usually just start clean.
                if len(current) > 1 or current_words >= target_words:
                    emit()
        if not current and words > max_words:
            # Oversized single paragraph: split on sentence boundaries.
            for piece in _split_long_paragraph(block[2], target_words):
                chunks.append(
                    Chunk(
                        seq=len(chunks),
                        text=piece,
                        char_start=block[0],
                        char_end=block[1],
                        token_estimate=int(len(piece.split()) * 1.35),
                    )
                )
            continue
        current.append(block)
        current_words += words

    if current:
        # Avoid emitting an overlap-only duplicate of the previous chunk.
        tail = "\n\n".join(b[2] for b in current)
        if not chunks or chunks[-1].text != tail:
            chunks.append(
                Chunk(
                    seq=len(chunks),
                    text=tail,
                    char_start=current[0][0],
                    char_end=current[-1][1],
                    token_estimate=int(len(tail.split()) * 1.35),
                )
            )
    return chunks


def _split_long_paragraph(paragraph: str, target_words: int) -> list[str]:
    import re

    sentences = re.split(r"(?<=[.!?…])\s+", paragraph)
    pieces: list[str] = []
    buf: list[str] = []
    count = 0
    for sentence in sentences:
        n = len(sentence.split())
        if buf and count + n > target_words:
            pieces.append(" ".join(buf))
            buf, count = [], 0
        buf.append(sentence)
        count += n
    if buf:
        pieces.append(" ".join(buf))
    return pieces
