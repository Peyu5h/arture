"""the background loops: ours, written out as chords, patterns and tunes."""

from band import Loop, chord, clap, hat, kick, near, shaped, wav

SHAKE = "VSCO 1 Percussion/varWood/Camo's Shaker/shake{}.wav"
TRIANGLE = "VSCO 1 Percussion/varMetal/triangle/1/triangle1_hit_{}.wav"
CLAVES = "Percussion/Claves1_Hit_v1_rr1_Sum.wav"
DRUM = "VSCO 1 Percussion/drums/bass/bdrum_{}.wav"


def hit(path, most=1.0):
    x = wav(path)[:, : int(most * 48_000)]
    return x / abs(x).max()


def tune(l, name, line, loud, pan=0.0, send=0.3, ring=0.4, at=0.0):
    """`line` is midi:beats after each other, with - for a rest."""
    for word in line.split():
        midi, beats = word.split(":")
        if midi != "-":
            l.note(name, at, int(midi), float(beats), loud, pan, send, ring)
        at += float(beats)


def morning():
    l = Loop(80, 32, room=2.2)
    bars = ["Fmaj7", "G6", "Em7", "Am7", "Fmaj7", "G6", "Cadd9", "Cadd9"]
    for i, name in enumerate(bars):
        at = i * 4
        low = near(chord(name, 2)[:1], 41, 52)[0]
        l.note("piano", at, low, 4, 0.36, -0.15, 0.3, 1.2)
        l.note("piano", at + 2, near([low + 7], 48, 60)[0], 2, 0.24, -0.1, 0.3, 1)
        up = near(chord(name), 57, 72)
        for k, step in enumerate((0, 1, 2, 3, 2, 1, 2, 1)):
            l.note("piano", at + k / 2, up[step % len(up)], 0.9, 0.15 + 0.04 * (k % 4 == 0), 0.1, 0.35, 0.9)
        for p in near(chord(name), 48, 62)[:3]:
            l.note("cello", at, p, 4, 0.1, 0.25, 0.5, 1.4, rise=0.9)
    tune(l, "piano", "76:3 74:1 71:4 74:3 71:1 72:4 76:2 79:2 74:3 72:1 72:6 -:2", 0.46, 0.15, 0.4, 1.4)
    return l


def sunny():
    l = Loop(120, 64, room=0.9)
    for i in range(16):
        name = ["C", "G", "Am", "F", "C", "G", "F", "G"][i % 8]
        at = i * 4
        low = near(chord(name, 1)[:1], 36, 47)[0]
        l.note("bass pizz", at, low, 1, 0.75, 0, 0.1, 0.4)
        l.note("bass pizz", at + 2, low + (7 if low < 41 else -5), 1, 0.6, 0, 0.1, 0.4)
        for k in (1, 2.5, 3):
            for p in near(chord(name), 60, 71):
                l.note("pizz", at + k, p, 0.4, 0.26, 0.3, 0.3, 0.3)
        for p in near(chord(name), 52, 62)[:2]:
            l.note("cello pizz", at + 1, p, 0.4, 0.3, -0.3, 0.3, 0.3)
        for k in range(8):
            l.put(hit(SHAKE.format(1 + k % 8), 0.3), at + k / 2, 0.1 if k % 2 else 0.16, -0.4, 0.1)
        for k in (1, 3):
            l.put(clap(), at + k, 0.22, 0.05, 0.25)
        l.put(kick(), at, 0.35, 0, 0.02)
        l.put(kick(), at + 2.5, 0.25, 0, 0.02)
    line = "76:.5 79:.5 -:.5 79:.5 76:.5 74:.5 72:1 74:.5 74:.5 -:.5 71:.5 74:1 -:1 72:.5 76:.5 -:.5 76:.5 74:.5 72:.5 69:1 72:.5 72:.5 -:.5 69:.5 72:1 -:1 "
    end = "76:.5 79:.5 -:.5 79:.5 84:.5 83:.5 79:1 74:.5 79:.5 -:.5 74:.5 71:1 -:1 72:.5 77:.5 -:.5 77:.5 76:.5 74:.5 72:1 74:1 71:1 67:1 -:1"
    tune(l, "marimba", line + end, 0.42, -0.1, 0.25, 0.4)
    tune(l, "marimba", line + end, 0.42, -0.1, 0.25, 0.4, at=32)
    tune(l, "glock", line + end, 0.14, 0.35, 0.4, 0.8, at=32)
    return l


def horizon():
    l = Loop(60, 32, room=3.2)
    for i, name in enumerate(["Am", "F", "C", "G", "Dm", "Am", "F", "G"]):
        at = i * 4
        low = near(chord(name, 2)[:1], 36, 47)[0]
        l.note("cello", at, low, 4, 0.34, -0.25, 0.5, 1.8, rise=0.7)
        l.note("cello", at, near([low + 7], 45, 57)[0], 4, 0.2, -0.15, 0.5, 1.8, rise=0.7)
        for p in near(chord(name), 55, 66):
            l.note("viola", at, p, 4, 0.2, 0.15, 0.55, 1.8, rise=0.8)
        for k, p in ((1, 2), (2.5, 1)):
            l.note("piano", at + k, near(chord(name), 72, 83)[p], 2, 0.32, 0.3, 0.7, 1.8)
    line = [(72, 4), (69, 4), (76, 4), (74, 4), (77, 3), (76, 1), (72, 4), (69, 2), (72, 2), (74, 4)]
    at = 0
    for midi, beats in line:
        l.note("violin", at, midi, beats, 0.42, -0.3, 0.6, 1.2, rise=0.35)
        at += beats
    return l


def drive():
    l = Loop(96, 64, room=1.8)
    for i in range(16):
        name = ["Am", "F", "C", "G"][i // 2 % 4]
        at = i * 4
        low = near(chord(name, 1)[:1], 33, 44)[0]
        for k in range(8):
            l.note("bass", at + k / 2, low + (12 if k in (3, 6) else 0), 0.42, 0.42 if k % 2 == 0 else 0.3, 0, 0.02, 0.05)
        if i % 2 == 0:
            for j, p in enumerate(near(chord(name + "add9" if name[-1] != "m" else name + "7"), 52, 67)):
                l.note("pad", at, p, 8, 0.13, (-0.5, 0.5, -0.2, 0.2)[j % 4], 0.35, 0.8)
        up = near(chord(name), 69, 88)
        up = up + [up[0] + 12]
        for k in range(16):
            l.note("pluck", at + k / 4, up[(0, 2, 1, 3, 2, 1, 3, 0)[k % 8] % len(up)], 0.25, 0.085 + 0.03 * (k % 4 == 0), 0.45 if k % 2 else -0.45, 0.45, 0.3)
        for k in range(4):
            l.put(kick(), at + k, 0.62, 0, 0.02)
            l.put(hat(0.03), at + k + 0.5, 0.17, 0.2, 0.06)
        for k in (1, 3):
            l.put(clap(), at + k, 0.34, 0, 0.35)
    tune(l, "keys", "76:3 74:1 72:4 69:6 -:2 79:3 76:1 72:4 74:6 -:2 76:3 74:1 72:2 74:2 77:3 76:1 72:4 79:3 81:1 79:2 76:2 74:6 -:2", 0.27, 0.1, 0.5, 0.8)
    return l


def coffee():
    l = Loop(80, 32, room=1.0)
    late = 0.09
    for i, name in enumerate(["Dm9", "G7", "Cmaj7", "Am7"] * 2):
        at = i * 4
        low = near(chord(name, 1)[:1], 33, 44)[0]
        l.note("bass", at, low, 1.4, 0.5, 0, 0.02, 0.1)
        l.note("bass", at + 2.5 + late, low + 7 if low < 38 else low - 5, 0.9, 0.36, 0, 0.02, 0.1)
        for k, beats in ((0, 1.6), (1.5 + late, 2.2)):
            for j, p in enumerate(near(chord(name)[1:], 57, 71)):
                l.note("keys", at + k + j * 0.02, p, beats, 0.17, -0.15 + 0.1 * j, 0.25, 0.5)
        for k in (0, 1.5 + late, 2.5 + late):
            l.put(kick(), at + k, 0.5 if k == 0 else 0.36, 0, 0.02)
        for k in (1, 3):
            l.put(shaped(clap(), high=3600, slope=2), at + k + 0.02, 0.36, 0.05, 0.15)
        for k in range(4):
            l.put(hat(0.022), at + k, 0.09, -0.25, 0.05)
            l.put(hat(0.03), at + k + 0.5 + late, 0.13, -0.25, 0.05)
    tune(l, "keys", "-:1 81:.5 79:.5 77:2 -:1 74:.5 76:.5 77:1 79:1 76:3 -:1 72:1 76:1 79:2 -:1 81:.5 79:.5 77:1 81:1 -:1 83:.5 81:.5 79:2 76:4 -:4", 0.15, 0.25, 0.4, 0.7)
    return l


def forward():
    l = Loop(120, 64, room=1.5)
    for i in range(16):
        name = ["D", "A", "Bm", "G"][i // 2 % 4]
        at = i * 4
        low = near(chord(name, 1)[:1], 31, 42)[0]
        for k in range(8):
            l.note("bass", at + k / 2, low, 0.4, 0.26, 0, 0.02, 0.05)
        up = near(chord(name if name[-1] == "m" else name + "add9"), 62, 77)
        for k in range(8):
            l.note("pluck", at + k / 2, up[(0, 2, 1, 2, 3, 2, 1, 2)[k] % len(up)], 0.4, 0.2 + 0.05 * (k % 4 == 0), 0.35 if k % 2 else -0.35, 0.3, 0.3)
        if i % 2 == 0:
            for p in near(chord(name), 57, 69):
                l.note("piano", at, p, 7, 0.3, 0.1, 0.35, 1)
                l.note("piano", at + 3.5, p, 4, 0.2, 0.1, 0.35, 1)
            for p in near(chord(name), 50, 61)[:2]:
                l.note("cello", at, p, 8, 0.1, -0.3, 0.4, 0.9, rise=0.6)
        for k in range(4):
            l.put(kick(), at + k, 0.42, 0, 0.02)
        for k in (1, 3):
            l.put(clap(), at + k, 0.22, 0.05, 0.3)
        for k in range(8):
            l.put(hat(0.025), at + k / 2, 0.11 if k % 2 else 0.06, 0.3, 0.05)
    tune(l, "piano", "78:2 81:2 78:4 76:3 73:1 76:4 74:2 78:2 81:4 83:3 81:1 79:4", 0.48, -0.1, 0.4, 1, at=32)
    tune(l, "violin", "66:8 64:8 66:8 67:8", 0.2, 0.35, 0.6, 1.0, at=32)
    return l


def tiptoe():
    l = Loop(120, 64, room=0.7)
    for i in range(16):
        name = ["Am", "Am", "E7", "E7", "Am", "Am", "E7", "Am", "Dm", "Dm", "Am", "Am", "E7", "E7", "Am", "Am"][i]
        at = i * 4
        root = near(chord(name, 1)[:1], 33, 44)[0]
        for k, p in enumerate((root, root + 7 if root < 38 else root - 5)):
            l.note("bass pizz", at + k * 2, p, 0.8, 0.8, 0, 0.1, 0.3)
        for k in (1, 3):
            for p in near(chord(name), 57, 68)[:3]:
                l.note("cello pizz", at + k, p, 0.3, 0.3, -0.25, 0.25, 0.2)
        l.put(hit(CLAVES, 0.2), at + 1.5, 0.26, 0.45, 0.3)
        l.put(hit(CLAVES, 0.2), at + 3, 0.2, 0.45, 0.3)
        if i % 2:
            l.put(hit(TRIANGLE.format("mp_muted1"), 0.4), at + 3.5, 0.16, -0.5, 0.2)
        for k in range(4):
            l.put(hit(SHAKE.format(1 + k), 0.25), at + k + 0.5, 0.16, 0.2, 0.1)
    a = "69:.5 -:.5 72:.5 -:.5 76:.5 75:.5 76:1 -:1 74:.5 72:.5 71:.5 69:.5 -:1 68:.5 -:.5 71:.5 -:.5 76:.5 -:.5 74:1 -:1 72:.5 71:.5 68:.5 64:.5 -:1 "
    b = "69:.5 -:.5 72:.5 -:.5 76:.5 75:.5 76:1 81:.5 80:.5 79:.5 78:.5 77:.5 76:.5 -:1 74:.5 -:.5 71:.5 -:.5 68:.5 -:.5 71:1 69:1 -:3 "
    c = "77:.5 -:.5 74:.5 -:.5 69:1 74:1 77:.5 76:.5 74:.5 72:.5 -:2 76:.5 -:.5 72:.5 -:.5 69:1 72:1 76:.5 74:.5 72:.5 71:.5 -:2 "
    d = "71:.5 -:.5 74:.5 -:.5 76:.5 77:.5 76:1 74:.5 72:.5 71:.5 68:.5 -:2 69:1 72:.5 71:.5 69:1 -:1 57:1 -:3"
    tune(l, "marimba", a + b + c + d, 0.5, 0.1, 0.2, 0.25)
    return l


def moment():
    l = Loop(96, 64, room=2.6)
    for i in range(16):
        name = ["Cm", "Ab", "Eb", "Bb"][i // 2 % 4]
        at = i * 4
        up = near(chord(name), 60, 74)
        low = near(chord(name, 2), 48, 60)
        for k in range(16):
            accent = 0.36 if k % 4 == 0 else 0.22
            l.note("spic", at + k / 4, up[(0, 2, 1, 2)[k % 4] % len(up)], 0.25, accent, -0.35, 0.35, 0.15)
            if k % 2 == 0:
                l.note("cello spic", at + k / 4, low[(0, 0, 1, 0)[k // 2 % 4]], 0.4, accent * 1.3, 0.3, 0.3, 0.2)
        if i % 2 == 0:
            root = near(low[:1], 36, 47)[0]
            l.note("cello", at, root, 8, 0.34, 0.2, 0.4, 1.4, rise=0.3)
            for p in near(chord(name), 50, 62):
                l.note("horn", at, p, 8, 0.17, 0.0, 0.55, 1.4, rise=0.5)
            l.put(hit(DRUM.format("ff_1"), 2.2), at, 0.75, 0, 0.35)
        l.put(hit(DRUM.format("mp_1"), 1.4), at + 2.5, 0.4, 0, 0.3)
        l.put(hit(DRUM.format("mp_1"), 1.4), at + 3, 0.46, 0, 0.3)
    at = 32
    for midi, beats in ((79, 6), (77, 2), (75, 6), (72, 2), (79, 6), (82, 2), (77, 8)):
        l.note("violin", at, midi, beats, 0.45, -0.2, 0.55, 1.2, rise=0.25)
        at += beats
    return l


def focus():
    l = Loop(60, 32, room=4)
    for i, name in enumerate(["Dadd9", "Bm7", "Gadd9", "Em7"]):
        at = i * 8
        for j, p in enumerate(near(chord(name), 50, 66)):
            l.note("pad", at, p, 9, 0.2, (-0.6, 0.4, -0.2, 0.6)[j % 4], 0.5, 2.5)
        l.note("bass", at, near(chord(name, 1)[:1], 31, 42)[0], 7, 0.16, 0, 0.2, 1.5, rise=0.4)
    for at, midi in ((1, 78), (3.5, 81), (6, 76), (10, 78), (13, 74), (17, 79), (19.5, 74), (22, 81), (26, 79), (29, 76)):
        l.note("harp", at, midi, 3, 0.32, 0.3 if at % 2 else -0.3, 0.9, 2)
    return l


def dark():
    l = Loop(128, 64, room=1.2)
    for i in range(16):
        name = ["Fm7", "Db", "Ab", "Eb"][i // 2 % 4]
        at = i * 4
        low = near(chord(name, 1)[:1], 32, 43)[0]
        for k in range(4):
            l.put(kick(), at + k, 0.7, 0, 0.02)
            l.note("bass", at + k + 0.5, low, 0.4, 0.46, 0, 0.02, 0.05)
            l.put(hat(0.06), at + k + 0.5, 0.17, 0.15, 0.06)
        l.note("bass", at + 3.75, low + 12, 0.2, 0.3, 0, 0.02, 0.05)
        for k in range(16):
            l.put(hat(0.015), at + k / 4, 0.05, -0.3, 0.03)
        for k in (1, 3):
            l.put(clap(), at + k, 0.36, 0, 0.25)
        for k in (0, 0.75, 1.5, 2.75):
            for j, p in enumerate(near(chord(name), 60, 74)):
                l.note("keys", at + k, p, 0.3, 0.16, -0.3 + 0.2 * j, 0.4, 0.2)
        if i % 2 == 0:
            for p in near(chord(name), 53, 65):
                l.note("pad", at, p, 8, 0.09, 0.2, 0.4, 0.6)
    tune(l, "pluck", "-:1.5 84:.5 82:.5 80:.5 -:1 77:.5 -:3.5 " * 4, 0.14, 0.3, 0.6, 0.3, at=32)
    return l


def waltz():
    l = Loop(90, 48, room=1.8)
    bars = ["G", "Em", "C", "D", "G", "Em", "C", "D", "Em", "Bm", "C", "G", "Am", "D", "G", "G"]
    for i, name in enumerate(bars):
        at = i * 3
        low = near(chord(name, 2)[:1], 38, 49)[0]
        l.note("cello pizz", at, low, 1, 0.55, -0.1, 0.25, 0.6)
        up = near(chord(name), 55, 69)
        for k, p in enumerate((0, 1, 2, 3, 2, 1)):
            l.note("harp", at + k / 2, (up + [up[0] + 12])[p], 1, 0.24, 0.3, 0.35, 1)
    line = "74:2 79:1 76:2 71:1 72:1 74:1 76:1 74:3 74:2 79:1 83:2 81:1 79:1 76:1 72:1 74:3 79:2 76:1 74:2 71:1 72:1 76:1 79:1 74:3 76:2 72:1 74:1 72:1 69:1 67:3 -:3"
    tune(l, "flute", line, 0.24, -0.25, 0.45, 0.35)
    for at, midi in ((9, 86), (21, 86), (33, 86), (42, 83), (43, 86), (44, 91)):
        l.note("glock", at, midi, 2, 0.22, 0.4, 0.6, 1.5)
    return l


LOOPS = {
    "morning": morning,
    "sunny": sunny,
    "horizon": horizon,
    "drive": drive,
    "coffee": coffee,
    "forward": forward,
    "tiptoe": tiptoe,
    "moment": moment,
    "focus": focus,
    "dark": dark,
    "waltz": waltz,
}
