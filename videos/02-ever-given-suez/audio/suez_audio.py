# Ever Given short soundtrack: original synthesized score + SFX timed to words.json, mixed under the user's voice.
import sys, json
import numpy as np
from dsp import *
from instruments import *
from sfx_gen import whoosh, water_bed, breeze, creak, bubbles, stick_slip, rattle, WOOD

VOICE = "/home/user/oddstories4u-vids/videos/02-ever-given-suez/voice/voice_tight.wav"
OUT = sys.argv[1] if len(sys.argv) > 1 else "."
DUR = 3250 / 30
N = ns(DUR)
R = rng(7)

def buf():
    return np.zeros((2, N))

# ============================================================ MUSIC
mus = buf()
BEAT = 0.6  # 100 bpm
CH = {  # root (bass midi), triad (midi)
    "F": (41, [57, 60, 65]), "Bb": (46, [58, 62, 65]), "C": (48, [55, 60, 64]), "Dm": (38, [57, 62, 65]),
    "Gm": (43, [55, 58, 62]), "A": (45, [57, 61, 64]), "Am": (45, [57, 60, 64]), "Bbm": (46, [58, 61, 65]),
}

def groove(t0, t1, prog, vel=0.7, vib=True, drums=True, busy=False, seed=1):
    r = rng(seed)
    bar = 4 * BEAT
    k = 0
    t = t0
    while t < t1 - 0.05:
        root, tri = CH[prog[k % len(prog)]]
        # bass: 1, (and of 2), 3
        for off, note, v in [(0, root, 1.0), (1.5 * BEAT, root + 7, 0.55), (2 * BEAT, root + 7, 0.8), (3.5 * BEAT, root + 12, 0.45)]:
            if t + off < t1:
                place(mus, pan(pluck(m2f(note), vel * v, r, dur=0.7, bright=0.35), -0.1), t + off, 0.9)
        if drums:
            for b in range(4):
                tb = t + b * BEAT
                if tb >= t1:
                    break
                if b in (1, 3):
                    place(mus, pan(brush(0.55 * vel, r), 0.25), tb, 1.0)
                place(mus, pan(brush(0.22 * vel, r, dur=0.2), 0.35), tb + BEAT / 2, 1.0)
                if busy:
                    place(mus, pan(snare(0.12 * vel, r, dur=0.18), 0.15), tb + 0.75 * BEAT, 0.6)
        if vib:
            pat = [0, 1, 2, 1, 2, 0, 1, 2] if k % 2 == 0 else [2, 1, 0, 1, 0, 2, 1, 0]
            for i, p in enumerate(pat):
                ti = t + i * BEAT / 2
                if ti < t1 and (i % 2 == 0 or busy or k % 2):
                    place(mus, pan(vibes(m2f(tri[p] + 12), 0.32 * vel * (1.0 if i % 2 == 0 else 0.7), r, dur=0.9), 0.3 - 0.2 * p), ti, 0.8)
        k += 1
        t += bar

def padc(name, t, dur, vel=0.35, oct=0, warm=900):
    _, tri = CH[name]
    place(mus, pad([m2f(n + oct) for n in tri], dur, vel, rng(int(t * 10)), att=0.5, rel=0.8, warm=warm), t, 0.18)

def roll(a, b, v0, v1, seed):
    r = rng(seed)
    for t, v in snare_roll(a, b, v0, v1, r):
        place(mus, pan(snare(v, r, dur=0.2, buzz=True), 0.1), t, 0.5)

# hook 0-7.87: light curious groove
groove(0.25, 7.6, ["F", "Dm", "Bb", "C"], 0.6, seed=1)
# flash riser into 7.87
place(mus, cymbal(0.5, rng(2), 2.0)[::-1][-ns(1.4):] , 7.87 - 1.4, 0.35)
# setting 8.0-20.27
place(mus, cymbal(0.4, rng(3)), 8.0, 0.25)
groove(8.0, 20.1, ["F", "Bb", "F", "C"], 0.75, seed=4)
# tension 20.3-31: D minor drone, pulsing low pluck, timpani on the kicks
padc("Dm", 20.3, 10.6, 0.4, -12, warm=600)
for i, t in enumerate(np.arange(20.4, 30.9, BEAT / 2)):
    place(mus, pan(pluck(m2f(38 if (i // 8) % 2 == 0 else 39), 0.55 + 0.25 * (t - 20.4) / 10, rng(i), dur=0.35, bright=0.2), 0), t, 0.8)
for t in (25.04, 28.56):
    place(mus, timpani(73.4, 1.0, rng(int(t))), t, 1.1)
    place(mus, cymbal(0.35, rng(5), 1.6, bright=0.6), t, 0.2)
place(mus, timpani(55, 0.9, rng(9)), 30.42, 1.0)
# work 31-41.4: busy minor groove
groove(31.0, 41.2, ["Dm", "Bb", "Gm", "A"], 0.7, busy=True, seed=11)
# hero 41.4: glock run + brief major
for i, n in enumerate([77, 81, 84, 89, 93]):
    place(mus, pan(glock(m2f(n), 0.6, rng(20 + i)), 0.2), 41.45 + i * 0.075, 0.6)
groove(41.9, 44.8, ["F", "C"], 0.7, seed=21)
# queue: uh-oh brass
place(mus, pan(brass(m2f(60), 0.32, 0.55, rng(30), "soft"), -0.2), 45.0, 0.5)
place(mus, pan(brass(m2f(57), 0.6, 0.55, rng(31), "soft", fall=-1.0), -0.2), 45.4, 0.5)
padc("Bbm", 44.9, 5.6, 0.3, -12, warm=700)
place(mus, pan(brass(m2f(46), 0.4, 0.7, rng(32), "tuba"), 0), 48.1, 0.6)
place(mus, pan(brass(m2f(41), 1.0, 0.7, rng(33), "tuba", fall=-1.0), 0), 48.55, 0.6)
# refloat build 50.6-55.98, release
padc("Bb", 50.6, 2.8, 0.3, -12)
padc("C", 53.4, 2.6, 0.38, -12)
roll(53.6, 55.95, 0.05, 0.45, 40)
place(mus, cymbal(0.8, rng(41)), 55.98, 0.4)
place(mus, timpani(87.3, 1.0, rng(42)), 55.98, 0.9)
for n in (53, 57, 60, 65):
    place(mus, pan(brass(m2f(n), 1.5, 0.6, rng(n), "horn"), (n - 58) / 12), 55.98, 0.35)
for i, n in enumerate([84, 89]):
    place(mus, glock(m2f(n), 0.5, rng(50 + i)), 56.1 + i * 0.12, 0.5)
groove(57.4, 60.1, ["F", "C"], 0.6, seed=43)
# "Unluckily" 60.18: music stops dead. one low tuba note
place(mus, pan(brass(m2f(38), 0.9, 0.6, rng(44), "tuba", fall=-0.6), 0), 60.25, 0.6)
# explanation 63.6-77: slow vibes arpeggios + pad, no drums
for j, (c, t) in enumerate([("Dm", 63.6), ("Bb", 66.0), ("F", 68.4), ("C", 70.8), ("Dm", 73.2), ("A", 75.0)]):
    padc(c, t, 2.5 if c != "A" else 2.0, 0.26, -12, warm=700)
    _, tri = CH[c]
    for i, p in enumerate([0, 1, 2, 1]):
        place(mus, pan(vibes(m2f(tri[p] + 12), 0.3, rng(60 + j * 4 + i), dur=1.2), 0.2), t + i * BEAT, 0.7)
# money 77.3-84.4: plucky groove
groove(77.3, 84.4, ["F", "Dm", "Gm", "C"], 0.72, busy=True, seed=70)
# sad trombone on "reputation" 84.54
for i, (n, d, fl) in enumerate([(58, 0.32, 0), (57, 0.32, 0), (56, 0.32, 0), (55, 1.3, -0.5)]):
    b = brass(m2f(n), d, 0.6, rng(80 + i), "horn", scoop=-40, fall=fl)
    if i == 3:
        tv = tt(len(b) / SR)
        b = b * (1 - 0.35 * (0.5 + 0.5 * np.sin(TAU * 6 * tv)) * np.clip((tv - 0.3) / 0.3, 0, 1))
    place(mus, pan(b, 0.1), 84.6 + i * 0.36, 0.55)
# resolution 87.26-99.6: warm bright groove
place(mus, cymbal(0.3, rng(90)), 87.26, 0.2)
groove(87.26, 99.5, ["F", "Bb", "C", "F"], 0.75, seed=91)
for i, n in enumerate([84, 89]):
    place(mus, glock(m2f(n), 0.65, rng(95 + i)), 98.26 + i * 0.15, 0.6)
# question 99.96-104.9: suspense pad + clock ticks
padc("Dm", 99.9, 5.0, 0.35, -12, warm=600)
for i, t in enumerate(np.arange(100.0, 104.8, BEAT)):
    place(mus, pan(pluck(m2f(81 if i % 2 == 0 else 76), 0.35, rng(100 + i), dur=0.25, bright=0.8), 0.3 if i % 2 else -0.3), t, 0.6)
roll(103.6, 104.92, 0.03, 0.35, 110)
# 104.94 lift into "Tell me in the comments" + button
groove(104.94, 107.3, ["F", "C"], 0.7, seed=111)
for n in (53, 57, 60, 65):
    place(mus, pan(brass(m2f(n), 0.5, 0.85, rng(n + 200), "stab"), (n - 58) / 12), 107.45, 0.35)
place(mus, timpani(87.3, 1.0, rng(120)), 107.45, 1.0)
place(mus, cymbal(0.5, rng(121), 1.6), 107.45, 0.3)
place(mus, glock(m2f(89), 0.6, rng(122)), 107.5, 0.5)
# gentle room + soft tail fade
mus = convolve_st(mus, make_ir(1.1, 5, hf=0.6)) * 0.25 + mus
mus[:, ns(DUR - 0.5):] *= np.linspace(1, 0, N - ns(DUR - 0.5))[None, :]

# ============================================================ SFX
sfx = buf()

def ship_horn(dur, f=62.0, r=R, dist=0.0):
    t = tt(dur + 0.6)
    env = np.clip(t / 0.12, 0, 1) * np.where(t < dur, 1.0, np.exp(-(t - dur) / 0.18))
    ph = phase(f * (1 + 0.004 * np.sin(TAU * 4.5 * t)))
    y = sum((1 / k ** 0.8) * np.sin(k * ph) for k in range(1, 14))
    y = peq(lp(y, 900 - 500 * dist), 300, 6, 1.2) * env
    y += lp(r.standard_normal(len(t)), 300) * env * 0.05
    return y

def thud(r, big=1.0):
    t = tt(2.2)
    boom = np.sin(phase(42 * (1 + 0.8 * np.exp(-t / 0.05)))) * np.exp(-t / 0.5) * 1.6
    crunch = bp(colored(len(t), r, 0.6), 200, 3000, 1) * np.exp(-t / 0.35) * (1 - np.exp(-t / 0.01))
    grit = bubbles(1.5, r, 400, 2000, 7000, (0.001, 0.004))
    y = boom + crunch * 0.8
    y[: len(grit)] += grit * 0.5 * np.exp(-tt(1.5) / 0.4)
    metal = modal(2.2, [(96, 0.5, 0.9), (161, 0.35, 0.6), (243, 0.25, 0.5)], r)
    return fades((y + metal * 0.5) * big, 0.0, 0.2)

def engine(dur, r, f=9.0, hum=48.0, level=1.0, gruff=0.6):
    t = tt(dur)
    pulse = 0.5 + 0.5 * np.sin(TAU * f * t) ** 7 * np.sign(np.sin(TAU * f * t))
    rum = lp(colored(len(t), r, 1.2), 220, 2) * (0.4 + gruff * pulse)
    tone = sum(np.sin(TAU * hum * k * t + k) / k for k in (1, 2, 3)) * 0.25
    return (rum + tone * (0.6 + 0.4 * pulse)) * level * np.clip(t / 0.3, 0, 1) * np.clip((dur - t) / 0.4, 0, 1)

def pop(r, f=900):
    t = tt(0.12)
    return np.sin(phase(f * (1 + 0.8 * t / 0.12))) * np.exp(-t / 0.03) * 0.8

def paper(dur, r):
    n = ns(dur)
    t = np.arange(n) / SR
    y = bp(r.standard_normal(n), 1500, 7000, 1) * (0.3 + 0.7 * smooth_noise(n, r, 12) ** 2) * 0.6
    cr = bubbles(dur, r, 60, 2500, 8000, (0.001, 0.003)) * 0.7
    return (y + cr) * np.clip(t / 0.05, 0, 1) * np.clip((dur - t) / 0.08, 0, 1)

def kaching(r):
    t = tt(1.4)
    bell = modal(1.4, [(2637, 1.0, 0.6), (3951, 0.6, 0.45), (5274, 0.4, 0.3), (7040, 0.2, 0.2)], r)
    drawer = np.sin(phase(180 * (1 - 0.3 * t))) * np.exp(-t / 0.05) * 0.5
    coins = rattle(0.5, r, 60, np.exp(-np.linspace(0, 4, ns(0.5))), heavy=False) * 0.6
    y = bell * 0.7 + drawer
    y[ns(0.05): ns(0.05) + len(coins)] += coins
    return fades(y, 0.0, 0.1)

def gust(dur, r, level=1.0):
    b = breeze(dur, r, level, gust=0.5, bright=1400)
    n = b.shape[1]
    tn = np.linspace(0, 1, n)
    return b * (np.sin(np.pi * tn) ** 0.8)[None, :]

# ambience: water bed whole video, lower on the lot (69.5-77) and on the lake shot
wb = water_bed(DUR, rng(200), close=0.5, slosh_rate=0.4)
lvl = np.interp(np.arange(N) / SR, [0, 69.3, 69.6, 76.9, 77.2, 99.6, 100, DUR], [1, 1, 0.15, 0.15, 1, 1, 1.3, 1.3])
sfx += wb * lvl[None, :] * 0.5
sfx += breeze(DUR, rng(201), 0.35, gust=0.12, bright=700)
# flash whoosh + cut whooshes
place(sfx, widen(whoosh(1.0, rng(210), peak=0.8, tail=0.15), rng(211)), 7.87 - 0.8, 0.9)
for i, t in enumerate([20.27, 36.4, 44.73, 63.47, 77.0, 99.67]):
    place(sfx, widen(whoosh(0.6, rng(220 + i), peak=0.45, tail=0.12, f_lo=250, f_hi=1500), rng(i)), t - 0.45, 0.5)
# ship horn at the name
place(sfx, pan(ship_horn(1.8, 58), 0.0), 11.25, 0.9)
# wind picks up
place(sfx, gust(4.6, rng(230), 2.2), 20.0, 1.0)
place(sfx, gust(3.0, rng(231), 1.6), 23.0, 1.0)
# groundings
place(sfx, pan(thud(rng(240), 1.0), -0.2), 25.04, 1.0)
place(sfx, pan(thud(rng(241), 1.1), 0.25), 28.56, 1.0)
place(sfx, pan(creak(1.2, rng(242), 60, 90, WOOD, rough=0.2, scale=0.4), 0), 29.5, 0.5)
# tugs + ropes, dredger
place(sfx, pan(engine(5.0, rng(250), 7.5, 55, 1.0), -0.3), 32.6, 0.8)
place(sfx, pan(creak(1.4, rng(251), 90, 140, WOOD, rough=0.15, scale=0.6), 0.2), 33.3, 0.6)
place(sfx, pan(engine(3.5, rng(252), 4.0, 38, 1.0, gruff=0.3) + bubbles(3.5, rng(253), 50, 200, 900, (0.01, 0.04)) * 0.5, 0.3), 34.2, 0.8)
# digger: diesel + scrape + hydraulics, pops for hearts/likes
place(sfx, pan(engine(7.8, rng(260), 11, 70, 0.9, gruff=0.8), -0.1), 36.4, 0.8)
for i, t in enumerate([37.6, 39.0, 40.3]):
    sc = bp(colored(ns(0.7), rng(261 + i), 0.5), 400, 3500, 1) * np.sin(np.pi * tt(0.7) / 0.7) * 0.6
    place(sfx, pan(sc, 0.1), t, 0.8)
for i, t in enumerate(np.arange(41.45, 44.6, 0.28)):
    place(sfx, pan(pop(rng(270 + i), 700 + 300 * (i % 3)), (-0.5 + (i % 5) * 0.25)), t, 0.45)
# distant horns in the queue
for i, (t, f) in enumerate([(46.4, 66), (47.4, 74), (48.6, 59)]):
    place(sfx, pan(convolve_st(st(ship_horn(1.0, f, dist=1.0)), make_ir(2.0, 300 + i))[0], -0.6 + 0.6 * i), t, 0.35)
# refloat: tug horns, heave groan, release splash
for i, t in enumerate([54.25, 54.6]):
    place(sfx, pan(ship_horn(0.4, 110 + 20 * i), -0.4 + 0.8 * i), t, 0.5)
place(sfx, pan(creak(1.6, rng(280), 40, 70, WOOD, rough=0.25, scale=0.3), 0), 54.4, 0.7)
place(sfx, pan(engine(3.0, rng(281), 9, 60, 1.0), 0.0), 53.6, 0.6)
place(sfx, widen(bubbles(2.0, rng(282), 300, 200, 1500, (0.01, 0.05), np.exp(-tt(2.0) / 0.6)), rng(283)), 55.95, 0.8)
# explanation: wind on the stack
place(sfx, gust(6.0, rng(290), 1.8), 64.8, 1.0)
place(sfx, gust(7.5, rng(291), 1.4), 69.6, 1.0)
# money: paper unroll + ka-ching
place(sfx, pan(paper(1.6, rng(300)), 0.1), 77.3, 0.8)
place(sfx, pan(kaching(rng(301)), 0.2), 79.15, 0.55)
# patrol boat + free tug toots
place(sfx, pan(engine(5.5, rng(310), 22, 120, 0.6, gruff=0.5), 0.3), 92.5, 0.6)
for i, t in enumerate([97.85, 98.15]):
    place(sfx, pan(ship_horn(0.2, 165), 0.2), t, 0.45)
# captain question: wind + hull creak
place(sfx, gust(5.0, rng(320), 1.3), 99.9, 1.0)
place(sfx, pan(creak(1.5, rng(321), 50, 80, WOOD, rough=0.2, scale=0.35), -0.2), 101.6, 0.4)

# ============================================================ VOICE + MIX
v, sr = read_wav(VOICE)
assert sr == SR
voice = np.zeros((2, N))
vv = v[0][:N]
voice[:, :len(vv)] = vv[None, :]

def env_of(x, ms=120):
    e = np.abs(x).astype(float)
    k = ns(ms / 1000)
    e = np.convolve(e, np.ones(k) / k, mode="same")
    return e

venv = env_of(voice[0])
thr = np.percentile(venv[venv > 1e-4], 40)
duck = 1 - 0.35 * np.clip(venv / thr, 0, 1)
duck = np.convolve(duck, np.ones(ns(0.08)) / ns(0.08), mode="same")

voice = norm_to(voice, -15.4, "integrated")
mus = norm_to(mus, -25.8 + 1.5, "integrated") * duck[None, :]
sfx = norm_to(sfx, -29.1, "integrated")
mix = voice + mus + sfx
mix = norm_to(mix, -15.0, "integrated")

# simple lookahead limiter to -1.2 dBTP (on 4x oversampled peak estimate)
ceil = dbg(-1.5)
pk = np.max(np.abs(mix), axis=0)
g = np.minimum(1.0, ceil / np.maximum(pk, 1e-9))
from scipy.ndimage import minimum_filter1d
g = minimum_filter1d(g, ns(0.005))
g = np.convolve(g, np.ones(ns(0.004)) / ns(0.004), mode="same")
mix = mix * g[None, :]
for _ in range(3):
    tp = true_peak(mix)
    if tp <= -1.2:
        break
    mix *= dbg(-1.2 - tp - 0.05)
print("integrated", integrated(mix), "TP", true_peak(mix), "len", mix.shape[1] / SR)
write_wav(f"{OUT}/mix.wav", mix)
write_wav(f"{OUT}/music.wav", mus)
write_wav(f"{OUT}/sfx.wav", sfx)
