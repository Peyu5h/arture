"""instruments, notes and rooms for the sounds in the video library.

the instruments are single notes from vsco 2 community edition (cc0) in the folder SAMPLES names, or
made here from sines and noise. everything is mixed round a circle as long as the loop, so what
rings over its end is already there at its start.
"""

import os
import subprocess
from functools import lru_cache
from pathlib import Path

import numpy as np

RATE = 48_000
SAMPLES = Path(os.environ.get("SAMPLES", "samples"))
rng = np.random.default_rng(7)


def hz(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def shaped(x, low=None, high=None, slope=4):
    """lets through what is above `low` and below `high`."""
    n = x.shape[-1]
    f = np.fft.rfftfreq(n, 1 / RATE)
    g = np.ones_like(f)
    if high:
        g /= np.sqrt(1 + (f / high) ** (2 * slope))
    if low:
        g *= 1 / np.sqrt(1 + (low / np.maximum(f, 1e-3)) ** (2 * slope))
    return np.fft.irfft(np.fft.rfft(x) * g, n)


def seconds(s):
    return np.arange(int(s * RATE)) / RATE


@lru_cache(maxsize=None)
def wav(path):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(SAMPLES / path), "-f", "f32le", "-ac", "2", "-ar", str(RATE), "-"],
        check=True, capture_output=True,
    ).stdout
    x = np.frombuffer(raw, "<f4").reshape(-1, 2).T.astype(np.float64)
    loud = np.abs(x).max(axis=0)
    # starts right where it is struck
    first = int(np.argmax(loud > loud.max() * 0.03))
    return x[:, max(0, first - 96):]


NAMES = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}
# folder, what a file is called up to its note, what follows, and how many octaves it sounds above it
SETS = {
    "harp": ("Strings/Harp", "KSHarp_", "_m", 0),
    "marimba": ("Percussion/Marimba", "Marimba_hit_Outrigger_", "_loud", 1),
    "glock": ("Percussion/Glock", "glock_medium_", ".wav", 1),
    "pizz": ("Strings/Violin Section/Pizz", "VlnEns_Pizz_", "_v1_rr1", 1),
    "cello pizz": ("Strings/Cello Section/pizzT", "pizzT_", "_v1_RR1", 1),
    "bass pizz": ("Strings/Solo Contrabass/Pizz", "BKCtbss_Pizz_", "_v1_rr1", 1),
    "cello": ("Strings/Cello Section/susvib", "susvib_", "_v1_1", 1),
    "viola": ("Strings/Viola Section/susvib", "ViolaEns_susvib_", "_v1_1", 1),
    "violin": ("Strings/Violin Section/susVib", "VlnEns_susVib_", "_v1", 1),
    "spic": ("Strings/Violin Section/Spic", "VlnEns_Spic_", "_v2_rr1", 1),
    "cello spic": ("Strings/Cello Section/spic", "spic_", "_v2_RR1", 1),
    "flute": ("Woodwinds/Flute/susvib", "LDFlute_susvib_", "_v1_1", 1),
    "horn": ("Brass/F Horn/sus", "MOHorn_sus_", "_v2_1", 1),
}


@lru_cache(maxsize=None)
def notes(name):
    """midi number to file, for one instrument."""
    if name == "piano":
        return {21 + int(p.stem[-3:]) * 2: f"Keys/Upright Piano/{p.name}" for p in (SAMPLES / "Keys/Upright Piano").glob("Player_dyn2*.wav")}
    folder, before, after, off = SETS[name]
    out = {}
    for p in (SAMPLES / folder).glob("*.wav"):
        if p.name.startswith(before) and after in p.name:
            said = p.name[len(before):].split(after)[0]
            out[12 * (int(said[-1]) + 1 + off) + NAMES[said[:-1]]] = f"{folder}/{p.name}"
    return out


@lru_cache(maxsize=None)
def pitch(path, midi):
    """what a recorded note really sounds at, in hz, close to what it is named after."""
    x = wav(path).mean(axis=0)[int(0.05 * RATE): int(0.9 * RATE)]
    x = x * np.hanning(x.size)
    same = np.fft.irfft(np.abs(np.fft.rfft(x, 4 * x.size)) ** 2)
    # over several waves at once, which tells a few cents apart
    waves = min(20, max(1, int(0.12 * hz(midi))))
    lag = waves * RATE / hz(midi)
    a, b = int(lag * 0.975), int(lag * 1.025) + 2
    at = a + int(np.argmax(same[a:b]))
    if at in (a, b - 1):
        return hz(midi)
    l, m, r = same[at - 1: at + 2]
    return waves * RATE / (at + 0.5 * (l - r) / (l - 2 * m + r))


@lru_cache(maxsize=4000)
def played(name, midi):
    have = notes(name)
    near = min(have, key=lambda m: abs(m - midi))
    x = wav(have[near])
    by = hz(midi) / pitch(have[near], near)
    at = np.arange(int(x.shape[1] / by)) * by
    out = np.stack([np.interp(at, np.arange(x.shape[1]), c) for c in x])
    return out / (np.abs(out).max() + 1e-9)


# made here


def pluck(midi, s):
    t = seconds(s)
    f = hz(midi)
    x = sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (3 + 2.2 * k)) / k for k in range(1, 9))
    return np.stack([x, x])


def keys(midi, s):
    """an electric piano: a sine bent by another that dies away first."""
    t = seconds(s)
    f = hz(midi)
    bend = np.sin(2 * np.pi * f * 14 * t) * np.exp(-t * 14) * 0.22 + np.sin(2 * np.pi * f * t) * 0.7 * np.exp(-t * 2)
    x = np.sin(2 * np.pi * f * t + bend) * np.exp(-t * 1.1)
    slow = 0.12 * np.sin(2 * np.pi * 4.6 * t)
    return np.stack([x * (1 + slow), x * (1 - slow)])


def pad(midi, s, bright=1400):
    t = seconds(s)
    out = []
    for side in (-1, 1):
        x = np.zeros_like(t)
        for k, cents in enumerate((-9, -3, 4, 10)):
            f = hz(midi) * 2 ** ((cents * side) / 1200)
            x += 2 * ((f * t + k * 0.37) % 1) - 1
        out.append(shaped(x / 4, high=bright, slope=2))
    env = np.minimum(1, t / min(0.9, s / 3)) * np.minimum(1, (s - t) / min(0.9, s / 3))
    return np.stack(out) * env


def bass(midi, s):
    t = seconds(s)
    x = np.sin(2 * np.pi * hz(midi) * t) + 0.35 * np.sin(4 * np.pi * hz(midi) * t) * np.exp(-t * 6)
    x = np.tanh(x * 1.4) * np.minimum(1, t / 0.006) * np.exp(-t * 1.2)
    return np.stack([x, x])


def kick():
    t = seconds(0.42)
    x = np.sin(2 * np.pi * (48 * t + 5.2 * (1 - np.exp(-t * 34)))) * np.exp(-t * 9)
    x += shaped(rng.standard_normal(t.size), low=1800) * np.exp(-t * 260) * 0.12
    return np.stack([x, x])


def hat(length=0.05):
    t = seconds(length * 6)
    x = [shaped(rng.standard_normal(t.size), low=7600) * np.exp(-t / length) for _ in (0, 1)]
    return np.stack(x) * 0.5


def clap():
    t = seconds(0.35)
    env = sum(np.where(t > d, np.exp(-(t - d) * k), 0) for d, k in ((0, 180), (0.011, 180), (0.022, 24)))
    return np.stack([shaped(rng.standard_normal(t.size), low=900, high=5200, slope=2) * env for _ in (0, 1)]) * 0.5


MADE = {"pluck": pluck, "keys": keys, "pad": pad, "bass": bass}


class Loop:
    def __init__(self, bpm, beats, room=1.6):
        self.beat = 60 / bpm
        self.n = round(beats * self.beat * RATE)
        self.beats = beats
        self.dry = np.zeros((2, self.n))
        self.wet = np.zeros((2, self.n))
        self.room = room

    def put(self, x, beat, loud=1.0, pan=0.0, send=0.2):
        at = round(beat * self.beat * RATE) % self.n
        gain = np.array([[np.cos((pan + 1) * np.pi / 4)], [np.sin((pan + 1) * np.pi / 4)]]) * loud * 1.4142
        x = x * gain
        while x.shape[1]:
            part, x = x[:, : self.n - at], x[:, self.n - at:]
            self.dry[:, at: at + part.shape[1]] += part
            self.wet[:, at: at + part.shape[1]] += part * send
            at = 0

    def note(self, name, beat, midi, beats=1.0, loud=0.5, pan=0.0, send=0.25, ring=0.25, rise=0.0):
        """a note held for some beats, with some seconds to die away after them."""
        s = beats * self.beat + ring
        if name in MADE:
            x = MADE[name](midi, s)
        else:
            x = played(name, midi)[:, : int(s * RATE)].copy()
        n = x.shape[1]
        end = min(n, int(ring * RATE))
        x[:, n - end:] *= np.cos(np.linspace(0, np.pi / 2, end)) ** 2
        if rise:
            k = min(n, int(rise * RATE))
            x[:, :k] *= np.sin(np.linspace(0, np.pi / 2, k)) ** 2
        self.put(x, beat, loud, pan, send)

    def mixed(self):
        t = seconds(min(self.room * 1.4, self.n / RATE))
        tail = [shaped(rng.standard_normal(t.size), low=180, high=5200, slope=2) * np.exp(-6.9 * t / self.room) for _ in (0, 1)]
        out = self.dry.copy()
        for c in (0, 1):
            ir = np.zeros(self.n)
            late = int(0.018 * RATE)
            m = min(t.size, self.n - late)
            ir[late: late + m] = tail[c][:m]
            ir /= np.sqrt((ir**2).sum())
            out[c] += np.fft.irfft(np.fft.rfft(self.wet[c]) * np.fft.rfft(ir), self.n)
        # a little less at the bottom and more at the top, for small speakers and under a voice
        f = np.maximum(np.fft.rfftfreq(self.n, 1 / RATE), 1)
        db = np.interp(np.log2(f), np.log2([20, 30, 110, 320, 1400, 4000]), [-30, -4.5, -4.5, 0, 1.5, 6.5])
        return np.stack([np.fft.irfft(np.fft.rfft(c) * 10 ** (db / 20), self.n) for c in out])


ROOTS = {**NAMES, "Db": 1, "Eb": 3, "Gb": 6, "Ab": 8, "Bb": 10}
KINDS = {"": (0, 4, 7), "m": (0, 3, 7), "7": (0, 4, 7, 10), "maj7": (0, 4, 7, 11), "m7": (0, 3, 7, 10), "sus2": (0, 2, 7), "sus4": (0, 5, 7), "add9": (0, 4, 7, 14), "m9": (0, 3, 7, 10, 14), "6": (0, 4, 7, 9)}


def chord(name, octave=4):
    root = name[:2] if name[1:2] in ("b", "#") else name[:1]
    base = 12 * (octave + 1) + ROOTS[root]
    return [base + i for i in KINDS[name[len(root):]]]


def near(pitches, low, high):
    """the same notes moved by octaves into a range, low to high."""
    out = set()
    for p in pitches:
        while p < low:
            p += 12
        while p > high:
            p -= 12
        out.add(p)
    return sorted(out)
