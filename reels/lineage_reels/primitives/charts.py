"""Result charts for reported numbers. One protocol per chart, always labelled, never colour alone."""

from __future__ import annotations

from dataclasses import dataclass

from manim import LEFT, RIGHT, Line, Rectangle, VGroup

from ..design import theme
from .text import text


@dataclass
class Row:
    label: str
    value: float  # 0..1
    display: str  # the value as the source reports it, e.g. "95%"
    highlight: bool = False  # the reel's subject; drawn in its action-family colour


class ResultBars(VGroup):
    """Horizontal bars on a shared 0-100% scale, label above each bar, value at its end."""

    def __init__(self, rows: list[Row], *, width: float, family: str = "diffusion", bar_h: float = 0.42, row_gap: float = 0.5, label_size: float | str = "label", value_size: float | str = "value"):
        super().__init__()
        self.rows = rows
        self.bars = VGroup()
        self.values = VGroup()
        self.labels = VGroup()
        self.full_width = width
        y = 0.0
        first_top = None
        for row in rows:
            label = text(row.label, role="label", size=label_size, color="ink" if row.highlight else "muted")
            label.move_to([0.16, y, 0], aligned_edge=LEFT)  # clear of the zero axis
            bar_y = y - label.height / 2 - 0.14 - bar_h / 2
            w = max(width * row.value, 0.001)
            if row.highlight:
                bar = Rectangle(width=w, height=bar_h).set_fill(theme.role("diffusion-fill") if family == "diffusion" else theme.role(family), 1)
                bar.set_stroke(theme.role(family), width=2)
            else:
                bar = Rectangle(width=w, height=bar_h).set_fill(theme.role("baseline"), 0.75).set_stroke(width=0)
            bar.move_to([0, bar_y, 0], aligned_edge=LEFT)
            first_top = bar_y + bar_h / 2 if first_top is None else first_top
            if row.value == 0:
                bar = Line([0, bar_y - bar_h / 2, 0], [0, bar_y + bar_h / 2, 0]).set_stroke(theme.role("baseline"), width=4)
            value = text(row.display, role="strong", size=value_size, color="ink")
            value.next_to(bar, RIGHT, buff=0.18)
            self.labels.add(label)
            self.bars.add(bar)
            self.values.add(value)
            y = bar_y - bar_h / 2 - row_gap
        axis = Line([0, first_top + 0.08, 0], [0, y + row_gap - 0.08, 0]).set_stroke(theme.role("rule"), width=3)
        self.axis = axis
        self.add(axis, self.labels, self.bars, self.values)
