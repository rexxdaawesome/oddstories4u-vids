"""Synthesized music bed + SFX stems for the soldier short. Writes music.wav and sfx.wav only;
mix.py sets their levels against the voice. Rewrite the cue table for each new story."""
import numpy as np, subprocess, wave

SR = 48000
def _dur(p="voice.mp3"):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p], capture_output=True, text=True).stdout)
DUR = round(_dur() * 30) / 30   # total frames / 30, exactly as long as the voice
N = int(DUR * SR)
rng = np.random.default_rng(7)
t_all = np.arange(N) / SR

def load_voice():
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", "voice.mp3", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    v = np.frombuffer(raw, np.float32).copy()
    out = np.zeros(N, np.float32); out[:min(N, len(v))] = v[:N]; return out

def env(n, a=0.005, r=0.2, sus=None):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)
    return e

def lp(x, k):  # one-pole low-pass, k in (0,1)
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)): acc += k * (x[i] - acc); y[i] = acc
    return y

def lp_fast(x, cutoff):
    # FFT brick-ish low-pass (fast, fine for beds)
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)

def hp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 - 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)

def place(buf, sig, t0, gain=1.0):
    i = int(t0 * SR); j = min(N, i + len(sig))
    if i < N and j > i: buf[i:j] += sig[: j - i] * gain

midi = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------------- music ----------------
music = np.zeros(N, np.float32)
BPM = 104; beat = 60 / BPM
prog = [(57, [57, 60, 64]), (53, [53, 57, 60]), (55, [55, 59, 62]), (52, [52, 56, 59])]  # Am F G E
def pluck(f, dur=0.35, bright=0.5):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum((bright ** k) * np.sin(2 * np.pi * f * (k + 1) * t) / (k + 1) for k in range(6))
    return (s * env(n, 0.003, dur * 0.35)).astype(np.float32)
def brass(fs, dur):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for f in fs:
        ph = 2 * np.pi * f * t + 0.003 * np.sin(2 * np.pi * 5 * t)
        s += sum(np.sin((k + 1) * ph) / (k + 1) ** 1.3 for k in range(8))
    a = np.minimum(1, t / 0.08) * np.minimum(1, (dur - t) / 0.15).clip(0)
    return lp_fast((s * a).astype(np.float32), 1800) / len(fs)
def drum(kind):
    if kind == "kick":
        n = int(0.35 * SR); t = np.arange(n) / SR; f = 50 + 90 * np.exp(-t * 30)
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)).astype(np.float32)
    n = int(0.18 * SR); t = np.arange(n) / SR
    s = rng.standard_normal(n) * np.exp(-t * 28) * 0.6 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 20) * 0.5
    return hp_fast(s.astype(np.float32), 300)

def loop(t0, t1, prog, gain=1.0, bright=False):
    bar = 0; tt = t0
    while tt < t1:
        root, ch = prog[bar % len(prog)]
        place(music, brass([midi(m) for m in ch], beat * 4 * 0.98), tt, 0.06 * gain)
        for b in range(4):
            tb = tt + b * beat
            if tb >= t1: break
            place(music, drum("kick" if b % 2 == 0 else "snare"), tb, (0.5 if b % 2 == 0 else 0.26) * gain)
            # sneaky staccato walking bass: root, fifth, octave, fifth
            step = [0, 7, 12, 7][b]
            place(music, pluck(midi(root - 12 + step), 0.18, 0.45), tb, 0.38 * gain)
            place(music, pluck(midi(ch[(b + bar) % 3] + 12), 0.12, 0.65), tb + beat / 2, (0.16 if bright else 0.11) * gain)
            if bright: place(music, pluck(midi(ch[(b + 1) % 3] + 24), 0.2, 0.7), tb + beat * 0.75, 0.07 * gain)
        bar += 1; tt += beat * 4

BPM = 112; beat = 60 / BPM
SNEAK = [(57, [57, 60, 64]), (50, [50, 53, 57]), (52, [52, 56, 59]), (57, [57, 60, 64])]   # Am Dm E Am
HAPPY = [(60, [60, 64, 67]), (53, [53, 57, 60]), (55, [55, 59, 62]), (60, [60, 64, 67])]   # C F G C
STOP = 68.45      # "Dead silence"
RESUME = 79.87    # award reveal
loop(0.0, STOP, SNEAK)
i0 = int((STOP - 0.06) * SR); i1 = int(RESUME * SR)
music[i0:i1] *= np.linspace(1, 0, i1 - i0) ** 10
dn = int((RESUME - STOP) * SR); td = np.arange(dn) / SR
drone = (np.sin(2 * np.pi * 55 * td) + 0.5 * np.sin(2 * np.pi * 82.4 * td) + 0.3 * np.sin(2 * np.pi * 116.5 * td)) * np.minimum(1, td / 1.0) * np.minimum(1, (RESUME - STOP - td) / 0.3).clip(0)
place(music, lp_fast(drone.astype(np.float32), 500), STOP, 0.09)
loop(RESUME, DUR, HAPPY, 1.0, bright=True)

# ---------------- sfx ----------------
sfx = np.zeros(N, np.float32)
def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)
def thunk(f0=90, d=0.3):
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f0 * t * (1 + 0.6 * np.exp(-t * 40))) * np.exp(-t * 14) + lp_fast(noise(d), 1200) * np.exp(-t * 30) * 0.5).astype(np.float32)
def rumble(d):
    n = int(d * SR); t = np.arange(n) / SR
    s = lp_fast(noise(d), 160) * 3 * np.minimum(1, t / 0.15) * np.exp(-t / (d * 0.45))
    return s.astype(np.float32)
def crash(d=1.2):
    n = int(d * SR); t = np.arange(n) / SR; s = np.zeros(n, np.float32)
    for k in range(14):
        tk = rng.uniform(0, d * 0.6); i = int(tk * SR); g = thunk(rng.uniform(60, 160), 0.35) * rng.uniform(0.3, 0.9)
        s[i:i + len(g)] += g[: n - i]
    s += lp_fast(noise(d), 2500) * np.exp(-t * 3) * 0.25
    return s
def cuckoo():
    out = []
    for f, d in [(740, 0.16), (587, 0.24)]:
        n = int(d * SR); t = np.arange(n) / SR
        out.append(np.sin(2 * np.pi * f * t) * np.minimum(1, t / 0.01) * np.exp(-t * 6)); out.append(np.zeros(int(0.06 * SR)))
    return np.concatenate(out).astype(np.float32)
def scrape(d=0.8):
    n = int(d * SR); t = np.arange(n) / SR
    s = noise(d) * (0.5 + 0.5 * np.sin(2 * np.pi * 13 * t)) * np.sin(np.pi * t / d)
    s = hp_fast(lp_fast(s, 5000), 1500)
    ring = np.sin(2 * np.pi * 1870 * t) * np.exp(-t * 3) * 0.2
    return (s * 0.6 + ring).astype(np.float32)
def ting():
    n = int(1.2 * SR); t = np.arange(n) / SR
    return (sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(2093, 4), (3136, 6), (4186, 8)]) * 0.3).astype(np.float32)
def sting():
    n = int(2.0 * SR); t = np.arange(n) / SR
    low = np.sin(2 * np.pi * 41 * t) * np.exp(-t * 1.5) * 1.2
    hit = lp_fast(noise(2.0), 900) * np.exp(-t * 6) * 0.8
    stab = brass([midi(45), midi(48), midi(51)], 1.4); s = low + hit; s[: len(stab)] += stab * 2.2 * np.exp(-np.arange(len(stab)) / SR * 2)
    return s.astype(np.float32)
def creak(d=0.6, f0=140):
    n = int(d * SR); t = np.arange(n) / SR
    rate = f0 * (1 + 0.35 * np.sin(2 * np.pi * 1.3 * t / d))
    ph = np.cumsum(rate) / SR; pulses = (np.mod(ph, 1) < 0.08).astype(np.float32)
    s = lp_fast(pulses * (0.6 + 0.4 * rng.random(n).astype(np.float32)), 2200) * np.sin(np.pi * t / d)
    return hp_fast(s, 200) * 2.5
def snap():
    d = 0.5; n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(noise(d), 800) * np.exp(-t * 18) * 1.4 + np.pad(thunk(120, 0.4), (0, n - int(0.4 * SR))) * 0.6).astype(np.float32)
def splash(d=1.0):
    n = int(d * SR); t = np.arange(n) / SR
    s = lp_fast(noise(d), 4000) * (np.exp(-t * 4) * np.minimum(1, t / 0.01)) + lp_fast(noise(d), 400) * np.exp(-t * 7) * 1.5
    return s.astype(np.float32)
def whoosh(d=0.5):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 1500) * np.sin(np.pi * t / d) ** 2 * 0.6).astype(np.float32)
def snore(d=1.1):
    n = int(d * SR); t = np.arange(n) / SR
    buzz = (np.mod(np.cumsum(60 + 25 * np.sin(np.pi * t / d)) / SR, 1) < 0.3).astype(np.float32)
    return (lp_fast(buzz * 0.5 + noise(d) * 0.15, 700) * np.sin(np.pi * t / d) ** 2).astype(np.float32)
def leaves(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(lp_fast(noise(d), 6000), 2500) * (0.3 + 0.3 * np.sin(2 * np.pi * 0.7 * t) ** 2) * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.4)).astype(np.float32)
def water(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 900) * 0.5 + hp_fast(lp_fast(noise(d), 3000), 1200) * 0.15 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.4 * t))).astype(np.float32)

def beep(f0=1400, d=0.07):
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f0 * t) * env(n, 0.002, 0.02)).astype(np.float32)
def click():
    n = int(0.025 * SR); t = np.arange(n) / SR
    return hp_fast((noise(0.025) * np.exp(-t * 300)).astype(np.float32), 2000)
def ringburst(d=1.0):  # old-school desk phone: 440+480 Hz with 20 Hz bell warble
    n = int(d * SR); t = np.arange(n) / SR
    s = (np.sin(2 * np.pi * 440 * t) + np.sin(2 * np.pi * 480 * t)) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 20 * t)))
    return (s * np.minimum(1, t / 0.01) * np.minimum(1, (d - t) / 0.03).clip(0) * 0.5).astype(np.float32)
def schoolbell(d=1.4):
    n = int(d * SR); t = np.arange(n) / SR
    s = sum(np.sin(2 * np.pi * f * t) * a for f, a in [(1180, 1), (2950, 0.5), (4120, 0.3), (720, 0.4)])
    return (s * (0.55 + 0.45 * np.sin(2 * np.pi * 24 * t)) * np.minimum(1, t / 0.01) * np.minimum(1, (d - t) / 0.08).clip(0) * 0.4).astype(np.float32)
def sparkle():
    out = np.zeros(int(0.9 * SR), np.float32)
    for k, m in enumerate([84, 88, 91, 96]):
        g = ting(); g = g[: len(out) - int(k * 0.07 * SR)]
        out[int(k * 0.07 * SR): int(k * 0.07 * SR) + len(g)] += g * 0.6
    return out
def paper(d=0.35):
    n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(noise(d), 1500) * env(n, 0.01, d * 0.6) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 9 * t)))).astype(np.float32)

F = lambda f: f / 30
CUTS = [125, 296, 531, 881, 1084, 1149, 1326, 1501, 1661, 1746, 1871, 2311, 2396, 2501]
for c in CUTS: place(sfx, whoosh(0.4), F(c) - 0.12, 0.28)
# hook: the spam montage under "One button"
for k in range(10): place(sfx, beep(1400), F(2 + 4 * k), 0.4); place(sfx, click(), F(2 + 4 * k), 0.4)
# real presses: once, twice, then spammed
for f0 in [742, 773, 810]: place(sfx, click(), F(f0), 0.7); place(sfx, beep(1400), F(f0 + 1), 0.6)
for k in range(15): place(sfx, click(), F(836 + 3 * k), 0.5); place(sfx, beep(1400 + 60 * (k % 3)), F(837 + 3 * k), 0.45)
# office: the desk phone rings on each spoken "Ring" and in between
for t0 in [940, 966, 993, 1019, 1046, 1061, 1074]: place(sfx, ringburst(0.55), F(t0), 0.55)
place(sfx, splash(0.7), F(1098), 0.8)              # coffee
place(sfx, thunk(160, 0.18), F(1100), 0.5)          # mug hits the desk
for t0 in [1166, 1196, 1232, 1270, 1300]: place(sfx, ringburst(0.45), F(t0), 0.25)   # still ringing under Rick
place(sfx, click(), F(1160), 0.6)                   # radio key
place(sfx, beep(900, 0.18), F(1381), 0.4); place(sfx, beep(1200, 0.18), F(1462), 0.45)  # trace done
place(sfx, schoolbell(1.4), F(1518), 0.7)           # the bell
place(sfx, creak(0.5, 150), F(1712), 0.9)           # door swings
place(sfx, thunk(70, 0.4), F(1730), 1.0)            # door hits the wall
place(sfx, paper(0.3), F(1880), 0.6)                # clipboard
place(sfx, sting(), F(2293), 0.9)                   # "It was Jayden"
place(sfx, thunk(90, 0.3), F(2334), 0.8)            # write-up slapped down
place(sfx, paper(0.4), F(2330), 0.5)
place(sfx, sparkle(), F(2452), 0.6)                 # student of the month
place(sfx, ting(), F(2520), 0.4)

def write(name, x):
    fade = int(0.04 * SR); x = x.copy(); x[-fade:] *= np.linspace(1, 0, fade)
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with wave.open(name, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())

pk = max(np.abs(music).max(), np.abs(sfx).max(), 1e-9)   # shared headroom only; mix.py sets real levels
write("music.wav", music / pk * 0.9); write("sfx.wav", sfx / pk * 0.9)
print("stems ok", DUR)
