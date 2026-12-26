"""the short effects, most made from noise and sines, some from recorded notes."""

import numpy as np
from band import RATE, clap, played, rng, seconds, shaped, wav


def noise(s):
    return np.stack([rng.standard_normal(int(s * RATE)) for _ in (0, 1)])


def swept(s, path, wide=0.5):
    """noise heard through a window that moves: `path` gives its middle in hz for 0 to 1."""
    x = noise(s)
    size, hop = 2048, 512
    win = np.hanning(size)
    out = np.zeros_like(x)
    f = np.fft.rfftfreq(size, 1 / RATE)
    for at in range(0, x.shape[1] - size, hop):
        mid = path(at / x.shape[1])
        g = np.exp(-0.5 * (np.log2(np.maximum(f, 20) / mid) / wide) ** 2)
        out[:, at: at + size] += np.fft.irfft(np.fft.rfft(x[:, at: at + size] * win) * g, size) * win
    return out / (np.abs(out).max() + 1e-9)


def bell(s, peak):
    t = np.linspace(0, 1, int(s * RATE))
    up = np.sin(np.minimum(1, t / peak) * np.pi / 2) ** 2.4
    return np.where(t < peak, up, np.cos(np.clip((t - peak) / (1 - peak), 0, 1) * np.pi / 2) ** 2)


def over(x, a, b):
    """from one side to the other."""
    p = (np.linspace(a, b, x.shape[1]) + 1) * np.pi / 4
    return x * np.stack([np.cos(p), np.sin(p)]) * 1.41


def whoosh(s=0.75, low=300, high=4200, peak=0.55, a=-0.7, b=0.7):
    x = swept(s, lambda p: low * (high / low) ** np.sin(np.pi * min(1, p * 0.95)))
    return over(x * bell(s, peak), a, b)


def tone(f, s, die, rise=0.002):
    t = seconds(s)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * die) * np.minimum(1, t / rise)
    return np.stack([x, x])


def add(*parts):
    """(seconds, sound, loudness) laid over each other."""
    n = max(int(at * RATE) + x.shape[1] for at, x, _ in parts)
    out = np.zeros((2, n))
    for at, x, g in parts:
        i = int(at * RATE)
        out[:, i: i + x.shape[1]] += x * g
    return out


def tick(low=1800, high=9000, s=0.02, die=420):
    t = seconds(s)
    return shaped(noise(s), low=low, high=high, slope=2) * np.exp(-t * die)


def pop():
    t = seconds(0.12)
    x = np.sin(2 * np.pi * (320 * t + 520 * t**2 * 9)) * np.exp(-t * 42) * np.minimum(1, t / 0.002)
    return np.stack([x, x])


def key(loud):
    f = rng.uniform(0.85, 1.2)
    return add((0, tick(1400 * f, 7000 * f, 0.03, 300), 0.5), (0.002, tone(210 * f, 0.05, 90), 0.4), (0.07, tick(2400 * f, 9000, 0.02, 500), 0.16)) * loud


def typing():
    at, parts = 0.0, []
    for i in range(16):
        parts.append((at, key(rng.uniform(0.6, 1)), 1))
        at += rng.uniform(0.075, 0.14) + (0.12 if i in (4, 10) else 0)
    return add(*parts)


def riser():
    s = 2.4
    t = seconds(s)
    k = t / s
    hum = np.sin(2 * np.pi * np.cumsum(110 * 2 ** (k * 2.6)) / RATE) * 0.25
    x = swept(s, lambda p: 250 * 2 ** (p * 5), 0.7) * 0.9 + hum
    return x * k**2.2 * np.minimum(1, (s - t) / 0.02)


def boom():
    t = seconds(2.4)
    low = np.sin(2 * np.pi * (38 * t + 6 * (1 - np.exp(-t * 11)))) * np.exp(-t * 1.9)
    drum = wav("VSCO 1 Percussion/drums/bass/bdrum_fff_1.wav")[:, : t.size]
    drum = drum / np.abs(drum).max()
    return add((0, np.stack([low, low]), 0.8), (0, drum, 0.7))


def shutter():
    body = lambda: shaped(noise(0.05), low=700, high=6500, slope=2) * np.exp(-seconds(0.05) * 110)
    return add((0, body(), 0.8), (0.004, tone(900, 0.03, 160), 0.25), (0.085, body(), 1), (0.09, tone(620, 0.04, 120), 0.3))


def struck(name, midi, s):
    x = played(name, midi)[:, : int(s * RATE)].copy()
    n = min(x.shape[1], int(0.4 * RATE))
    x[:, -n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
    return x


def swell():
    x = wav("VSCO 1 Percussion/varMetal/Cymbals/susp/susp_hit_softmall_roll2_cresc.wav")[:, : int(3.2 * RATE)].copy()
    n = int(0.7 * RATE)
    x[:, -n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
    return x


def sparkle():
    x = wav("Percussion/BellTree_Stroke1_v1_Sum.wav")[:, : int(2.6 * RATE)].copy()
    n = int(1.2 * RATE)
    x[:, -n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
    return x


def scratch():
    s = 0.42
    t = seconds(s)
    speed = np.sin(2 * np.pi * 3.4 * t) * np.exp(-t * 2)
    x = swept(s, lambda p: 500 + 2600 * abs(np.sin(2 * np.pi * 3.4 * p * s)), 0.35)
    return x * np.abs(speed) ** 0.6


def drop():
    t = seconds(1.6)
    x = np.sin(2 * np.pi * np.cumsum(30 + 190 * np.exp(-t * 3.2)) / RATE) * np.exp(-t * 1.7)
    return np.stack([x, x])


def wrong():
    t = seconds(0.42)
    x = sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (147, 155)) * (np.abs(t - 0.19) > 0.03) * np.exp(-t * 2)
    return np.stack([shaped(x, high=1500, slope=2)] * 2)


def fly():
    return over(whoosh(1.3, 160, 1500, 0.5, 0, 0), -1, 1)


EFFECTS = {
    "whoosh": whoosh,
    "swipe": lambda: whoosh(0.32, 900, 6500, 0.4, 0.5, -0.5),
    "fly-by": fly,
    "riser": riser,
    "swell": swell,
    "hit": boom,
    "drop": drop,
    "click": lambda: add((0, tick(), 1), (0.001, tone(1500, 0.02, 300), 0.4)),
    "pop": pop,
    "ding": lambda: struck("glock", 96, 1.6),
    "success": lambda: add(*((i * 0.09, struck("glock", m, 1.2), 0.8) for i, m in enumerate((84, 88, 91, 96)))),
    "sparkle": sparkle,
    "wrong": wrong,
    "camera": shutter,
    "keyboard": typing,
    "scratch": scratch,
    "clap": lambda: add((0, clap(), 1), (0.013, clap(), 0.6), (0.021, clap(), 0.5)),
}
