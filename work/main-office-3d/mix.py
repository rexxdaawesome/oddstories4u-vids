#!/usr/bin/env python3
"""Level-locked mix:  python3 mix.py voice.mp3 music.wav sfx.wav [--out mix_raw.wav]

- The voice is untouched (no gain, no EQ, no re-timing).
- Music is set to exactly 50 % of the voice's gated RMS (-6.0 dB).
- SFX is set to 50 % of the voice's gated RMS, then pulled down further if needed so its
  peak is at most 0.7x the voice peak. It never goes louder than 50 %.
- No ducking, no compression. finish.sh applies one linear gain + a peak limiter to the whole mix.
Gated RMS = RMS over 50 ms blocks within 30 dB of the signal's loudest block (pauses ignored).
"""
import subprocess, sys, wave
import numpy as np

SR = 48000

def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()

def gated_rms(x, rel_db=-30.0, block=0.05):
    n = int(block * SR); m = len(x) // n
    if m == 0: return float(np.sqrt(np.mean(x ** 2)) + 1e-12)
    b = np.sqrt(np.mean(x[: m * n].reshape(m, n) ** 2, axis=1))
    bd = 20 * np.log10(b + 1e-12)
    keep = b[bd > bd.max() + rel_db]   # relative gate: scale-invariant, ignores pauses
    if len(keep) == 0: keep = b
    return float(np.sqrt(np.mean(keep ** 2)) + 1e-12)

db = lambda r: 20 * np.log10(max(r, 1e-12))

def fit(x, n):
    out = np.zeros(n, np.float32); out[: min(n, len(x))] = x[:n]; return out

def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    out = sys.argv[sys.argv.index("--out") + 1] if "--out" in sys.argv else "mix_raw.wav"
    if "--out" in sys.argv: args.remove(out)
    vpath, mpath, spath = args[:3]
    voice = load(vpath); N = len(voice)
    music, sfx = fit(load(mpath), N), fit(load(spath), N)

    v_rms, v_pk = gated_rms(voice), float(np.abs(voice).max())
    target = 0.5 * v_rms
    if np.abs(music).max() > 0: music *= target / gated_rms(music)
    if np.abs(sfx).max() > 0:
        sfx *= target / gated_rms(sfx)
        pk = float(np.abs(sfx).max())
        if pk > 0.7 * v_pk: sfx *= 0.7 * v_pk / pk

    mix = voice + music + sfx
    # headroom only (linear, whole mix) so the wav doesn't clip; finish.sh sets loudness
    peak = float(np.abs(mix).max())
    if peak > 0.98: mix *= 0.98 / peak
    with wave.open(out, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())

    print(f"voice  gated RMS {db(v_rms):6.1f} dBFS  peak {db(v_pk):6.1f} dBFS")
    for name, x in (("music", music), ("sfx", sfx)):
        if np.abs(x).max() == 0: print(f"{name:5s}  (silent)"); continue
        print(f"{name:5s}  {db(gated_rms(x)) - db(v_rms):+5.1f} dB vs voice   peak {float(np.abs(x).max()) / v_pk:.2f}x voice peak")
    print(f"wrote {out}  ({N / SR:.2f} s)   expect music -6.0 dB, sfx <= -6.0 dB")

if __name__ == "__main__":
    main()
