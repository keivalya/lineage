import re

from lineage_reels.design import layout, theme


def test_every_role_resolves_to_a_hex_colour():
    for name in theme.ROLES:
        assert re.fullmatch(r"#[0-9A-F]{6}", theme.role(name).upper()), name


def test_action_families_come_from_the_site_tokens():
    tokens = theme.tokens()
    assert theme.role("diffusion") == tokens["rep-diffusion-stroke"]
    assert theme.role("regression") == tokens["rep-regression-stroke"]


def test_safe_area_and_bands_nest_inside_the_frame():
    assert layout.FRAME.contains(layout.SAFE)
    for band in (layout.HEADER, layout.STAGE, layout.CAPTION):
        assert layout.SAFE.contains(band)
    assert layout.CAPTION.top <= layout.STAGE.bottom <= layout.STAGE.top <= layout.HEADER.bottom
    assert layout.PIXEL_WIDTH / layout.PIXEL_HEIGHT == layout.FRAME_WIDTH / layout.FRAME_HEIGHT == 9 / 16
