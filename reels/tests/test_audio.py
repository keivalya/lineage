import numpy as np

from lineage_reels.audio import music, sfx, voice


def test_lexicon_changes_only_what_is_spoken():
    assert voice.spoken("On a real robot pushing a T-block: 95% success.") == "On a real robot pushing a tee block: ninety-five percent success."


def test_score_is_deterministic_bounded_and_follows_the_scenes():
    scenes = [{"id": "hook", "start": 0, "end": 2}, {"id": "core", "start": 2, "end": 5}]
    a = music.score(scenes, 5.0, seed=3)
    b = music.score(scenes, 5.0, seed=3)
    assert a.shape == (2, int(5.0 * music.SR))
    assert np.array_equal(a, b)
    assert np.isfinite(a).all() and np.abs(a).max() <= 0.5 + 1e-9


def test_pause_detection_finds_a_gap():
    sr = voice.SAMPLE_RATE
    tone = 0.3 * np.sin(2 * np.pi * 220 * np.arange(int(0.5 * sr)) / sr)
    clip = np.concatenate([tone, np.zeros(int(0.2 * sr)), tone]).astype(np.float32)
    pauses, first, last = voice._silences(clip)
    assert len(pauses) == 1
    a, b = pauses[0]
    assert 0.45 < a < 0.55 and 0.65 < b < 0.75


def test_sound_design_events_land_on_their_frames():
    events = [{"t": 0.5, "kind": "pop"}, {"t": 1.0, "kind": "reveal", "gain": 0.5, "pan": 0.8}]
    track = sfx.track(events, 3.0)
    assert track.shape == (2, 3 * sfx.SR)
    onset = np.flatnonzero(np.abs(track[0]) > 1e-4)[0] / sfx.SR
    assert abs(onset - 0.5) < 0.01
    right, left = np.abs(track[1, int(1.0 * sfx.SR):]).sum(), np.abs(track[0, int(1.0 * sfx.SR):]).sum()
    assert right > left  # panned right


def test_reveal_accents_change_the_score():
    scenes = [{"id": "hook", "start": 0, "end": 4}]
    plain = music.score(scenes, 4.0)
    accented = music.score(scenes, 4.0, accents=[2.0])
    assert not np.allclose(plain, accented)
