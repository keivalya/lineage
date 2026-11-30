"""Text in the Lineage voice: Roboto Flex instances, sentence case, no monospace, no all-caps."""

from __future__ import annotations

from manim import LEFT, Text, VGroup

from ..design import fonts, theme

SIZES = {
    "caption": 38,
    "label": 30,
    "small": 24,
    "title": 30,
    "value": 40,
    "poster": 64,
}


def text(content: str, *, role: str = "text", size: str | float = "label", color: str = "ink", opacity: float = 1.0) -> Text:
    words = [w for w in content.split() if any(ch.isalpha() for ch in w)]
    shouting = len(words) >= 2 and all(w.isupper() for w in words)  # acronyms like IBC are names, not styling
    if content != content.strip() or shouting:
        raise ValueError(f"text must be trimmed and not set in all caps: {content!r}")
    font_size = SIZES[size] if isinstance(size, str) else size
    mob = Text(content, font=fonts.family(role), font_size=font_size, color=theme.role(color))
    mob.set_opacity(opacity)
    mob.lineage_text = content  # type: ignore[attr-defined]
    return mob


def wrap(content: str, max_width: float, *, max_lines: int = 2, line_gap: float = 0.16, align=None, **style) -> VGroup:
    """Greedy word wrap measured with the real font. Raises if it needs more than max_lines."""
    words = content.split()
    lines: list[str] = []
    current: list[str] = []
    for w in words:
        trial = " ".join(current + [w])
        if current and text(trial, **style).width > max_width:
            lines.append(" ".join(current))
            current = [w]
        else:
            current.append(w)
    if current:
        lines.append(" ".join(current))
    if len(lines) > max_lines:
        raise ValueError(f"{content!r} needs {len(lines)} lines at this size; the limit is {max_lines}")
    group = VGroup(*[text(line, **style) for line in lines])
    group.arrange(direction=[0, -1, 0], buff=line_gap, aligned_edge=align if align is not None else [0, 0, 0])
    if align is None:
        for line in group:
            line.set_x(group.get_x())
    group.lineage_text = content  # type: ignore[attr-defined]
    return group


__all__ = ["text", "wrap", "SIZES", "LEFT"]
