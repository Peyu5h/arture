"""writes every sound of the video library as opus, and what the panel needs to know about them.

SAMPLES=<a checkout of github.com/sgossner/VSCO-2-CE> python3 scripts/sounds/make.py
"""

import re
import subprocess
from pathlib import Path

import numpy as np
from band import RATE
from effects import EFFECTS
from loops import LOOPS

home = Path(__file__).resolve().parents[2]
out = home / "apps/web/public/assets/sounds"
facts = home / "packages/video/src/library/sounds.gen.ts"
out.mkdir(parents=True, exist_ok=True)


def raw(x):
    return np.clip(x, -1, 1).T.astype("<f4").tobytes()


PCM = ["-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "-"]


def loudness(x):
    r = subprocess.run(["ffmpeg", "-hide_banner", *PCM, "-af", "ebur128", "-f", "null", "-"], input=x.T.astype("<f4").tobytes(), capture_output=True)
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr.decode())[-1])


def held(x, top=0.84):
    """keeps peaks under `top` by turning down a moment around them, round the circle."""
    peak = np.abs(x).max(axis=0)
    need = np.minimum(1, top / np.maximum(peak, 1e-6))
    w = int(0.004 * RATE)
    low = np.min(np.stack([np.roll(need, k) for k in range(-w, w + 1, 16)]), axis=0)
    k = np.hanning(2 * w + 1)
    smooth = np.convolve(np.concatenate([low[-w:], low, low[:w]]), k / k.sum(), "valid")
    return x * smooth


BARS = 56
known = {}


def write(name, x, rate):
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", *PCM, "-c:a", "libopus", "-b:a", rate, "-vbr", "on", "-map_metadata", "-1", str(out / f"{name}.ogg")],
        input=raw(x), check=True,
    )
    parts = [np.sqrt((p**2).mean()) for p in np.array_split(np.abs(x).max(axis=0), BARS)]
    bars = "".join(str(round(9 * (p / max(parts)) ** 0.7)) for p in parts)
    known[name] = (x.shape[1] / RATE, (out / f"{name}.ogg").stat().st_size, bars)


for name, make in LOOPS.items():
    x = make().mixed()
    for _ in range(2):
        x = held(x * 10 ** ((-17 - loudness(x)) / 20))
    write(name, x, "64k")
    print(f"{name:10} {x.shape[1] / RATE:.3f}s {loudness(x):.1f} LUFS peak {np.abs(x).max():.2f}")

for name, make in EFFECTS.items():
    x = make()
    x = x * 0.8 / np.abs(x).max()
    n = int(0.004 * RATE)
    x[:, -n:] *= np.linspace(1, 0, n)
    # long enough to take hold of on a timeline, and never cut off by a last frame
    whole = max(3, int(np.ceil(x.shape[1] / RATE * 10 - 1e-6))) * RATE // 10
    x = np.pad(x, ((0, 0), (0, whole - x.shape[1])))
    write(name, x, "80k")
    print(f"{name:10} {x.shape[1] / RATE:.3f}s")

rows = [f'  {{ id: "{k}", seconds: {s:.4g}, bytes: {b}, bars: "{bars}" }},' for k, (s, b, bars) in known.items()]
facts.write_text("// written by scripts/sounds/make.py\nexport const FILES = [\n" + "\n".join(rows) + "\n] as const;\n")
