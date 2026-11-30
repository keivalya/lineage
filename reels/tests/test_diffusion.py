import numpy as np

from lineage_reels.primitives import diffusion


def _modes():
    t = np.linspace(0, 1, 16)
    left = np.stack([-np.sin(np.pi * t), 2 * t - 1], axis=1)
    right = left * np.array([-1, 1])
    return np.stack([left, right])


def test_sampler_is_deterministic_and_lands_on_a_mode_not_the_average():
    modes = _modes()
    a = diffusion.sample(modes, seed=4)
    b = diffusion.sample(modes, seed=4)
    assert np.array_equal(a, b)
    final = a[-1]
    k = diffusion.nearest_mode(final, modes)
    assert np.abs(final - modes[k]).max() < 0.15
    average = modes.mean(axis=0)
    assert np.abs(final - average).max() > 0.5


def test_different_noise_reaches_both_modes():
    modes = _modes()
    left = diffusion.find_seed(modes, 0)
    right = diffusion.find_seed(modes, 1)
    assert left != right
    assert diffusion.nearest_mode(diffusion.sample(modes, seed=right)[-1], modes) == 1


def test_noise_level_runs_from_noise_to_clean():
    lvl = diffusion.noise_level(48)
    assert lvl[0] > 0.99 and lvl[-1] == 0
    assert np.all(np.diff(lvl) <= 1e-12)
