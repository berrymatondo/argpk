"""Musique originale de 30 s pour le motion design ARGPK 360 (synthèse numpy).

120 BPM, mesure = 2 s, progression Am – F – C – G.
0–4 s   : nappe + montée (riser)
4 s     : impact, entrée kick + basse
8 s     : entrée arpège + charleston
12 s    : entrée claps
27 s    : impact de clôture, la nappe résonne jusqu'à la fin
"""
import sys
import wave
import numpy as np

SR = 48000
DUR = 30.0
N = int(SR * DUR)
rng = np.random.default_rng(42)
t_all = np.arange(N) / SR

def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)

BAR = 2.0
BEAT = 0.5
CHORDS = [  # (notes de la nappe, basse)
    ([57, 60, 64], 45),  # Am
    ([53, 57, 60], 41),  # F
    ([55, 60, 64], 48),  # C
    ([55, 59, 62], 43),  # G
]

L = np.zeros(N)
R = np.zeros(N)
pad_bus = np.zeros((2, N))

def add(buf, start, sig, gain=1.0):
    i = int(start * SR)
    if i >= N:
        return
    j = min(N, i + len(sig))
    buf[i:j] += sig[: j - i] * gain

def env_adsr(n, a, d, s, r):
    e = np.ones(n) * s
    na, nd, nr = int(a * SR), int(d * SR), int(r * SR)
    na = min(na, n); e[:na] = np.linspace(0, 1, na)
    nd = min(nd, n - na); e[na:na + nd] = np.linspace(1, s, nd)
    if nr < n:
        e[n - nr:] *= np.linspace(1, 0, nr)
    return e

def soft_saw(f, n, harmonics=10, detune=0.0, phase=0.0):
    t = np.arange(n) / SR
    out = np.zeros(n)
    f = f * 2 ** (detune / 1200)
    for k in range(1, harmonics + 1):
        if f * k > 9000:
            break
        out += np.sin(2 * np.pi * f * k * t + phase * k) / k ** 1.6
    return out

# ---------- Nappe (pad) ----------
bars = int(DUR / BAR)
for b in range(bars):
    notes, _ = CHORDS[b % 4]
    n = int((BAR + 0.6) * SR)  # léger chevauchement
    e = env_adsr(n, 0.35, 0.4, 0.8, 0.7)
    for m in notes:
        for side, det in ((0, -6), (1, 6)):
            sig = soft_saw(midi(m), n, detune=det, phase=rng.random() * 6.28) * e
            add(pad_bus[side], b * BAR, sig, 0.10)
# l'accord final résonne
notes, _ = CHORDS[2]
n = int(3.4 * SR)
e = env_adsr(n, 0.05, 0.6, 0.7, 2.2)
for m in notes + [72]:
    for side, det in ((0, -5), (1, 5)):
        add(pad_bus[side], 26.95, soft_saw(midi(m), n, detune=det) * e, 0.09)

# ---------- Arpège ----------
pattern = [0, 1, 2, 3, 2, 1, 2, 3]
for b in range(4, 13):  # 8 s → 26 s
    notes, _ = CHORDS[b % 4]
    tones = [notes[0] + 12, notes[1] + 12, notes[2] + 12, notes[0] + 24]
    for s in range(8):
        f = midi(tones[pattern[s]])
        n = int(0.4 * SR)
        tt = np.arange(n) / SR
        sig = (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(2 * np.pi * 2 * f * tt) + 0.12 * np.sin(2 * np.pi * 3 * f * tt)) * np.exp(-tt * 9)
        pan = 0.5 + 0.35 * np.sin(s * 0.9)
        add(pad_bus[0], b * BAR + s * 0.25, sig, 0.11 * (1 - pan) * 2)
        add(pad_bus[1], b * BAR + s * 0.25, sig, 0.11 * pan * 2)

# ---------- Réverbération simple (convolution FFT) sur le bus nappe/arpège ----------
def reverb(x, seconds=2.2, mix=0.35, seed=1):
    r = np.random.default_rng(seed)
    n = int(seconds * SR)
    ir = r.standard_normal(n) * np.exp(-np.arange(n) / SR * 3.2)
    ir /= np.sqrt(np.sum(ir ** 2))
    size = 1 << int(np.ceil(np.log2(len(x) + n)))
    wet = np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(ir, size), size)[: len(x)]
    return x * (1 - mix) + wet * mix

L += reverb(pad_bus[0], seed=1)
R += reverb(pad_bus[1], seed=2)

# ---------- Basse ----------
for b in range(2, 13):  # 4 s → 26 s
    _, root = CHORDS[b % 4]
    for beat in (0, 1.5, 2, 3.5):
        n = int(0.45 * SR)
        tt = np.arange(n) / SR
        f = midi(root)
        sig = (np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(2 * np.pi * 2 * f * tt)) * np.exp(-tt * 5) * np.minimum(1, tt * 200)
        for buf in (L, R):
            add(buf, b * BAR + beat * BEAT, sig, 0.30)

# ---------- Batterie ----------
def kick():
    n = int(0.35 * SR)
    tt = np.arange(n) / SR
    f = 45 + 75 * np.exp(-tt * 30)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-tt * 9)

def noise_hit(dur, decay, hp=True):
    n = int(dur * SR)
    x = rng.standard_normal(n)
    if hp:
        x = np.diff(x, prepend=0)
    return x * np.exp(-np.arange(n) / SR * decay)

K = kick()
for i in range(int(4.0 / BEAT), int(26.95 / BEAT)):
    for buf in (L, R):
        add(buf, i * BEAT, K, 0.42)
for i in range(int(8.0 / BEAT), int(26.95 / BEAT)):
    h = noise_hit(0.08, 60)
    add(L, i * BEAT + 0.25, h, 0.035)
    add(R, i * BEAT + 0.25, h, 0.045)
for i in range(int(12.0 / BEAT), int(26.95 / BEAT)):
    if i % 2 == 1:  # temps 2 et 4
        c = noise_hit(0.25, 18, hp=False)
        c = np.diff(c, prepend=0) * 0.6 + c * 0.15
        for buf in (L, R):
            add(buf, i * BEAT, c, 0.07)

# ---------- Montée (riser) puis impacts ----------
n = int(3.6 * SR)
tt = np.arange(n) / SR
riser = np.diff(rng.standard_normal(n), prepend=0) * (tt / tt[-1]) ** 2.5
add(L, 0.4, riser, 0.05)
add(R, 0.4, riser[::-1][::-1], 0.05)

def impact():
    n = int(2.0 * SR)
    tt = np.arange(n) / SR
    boom = np.sin(2 * np.pi * (38 + 40 * np.exp(-tt * 12)) * tt) * np.exp(-tt * 2.5)
    crash = np.diff(rng.standard_normal(n), prepend=0) * np.exp(-tt * 3.5)
    return boom * 0.6 + crash * 0.12

for at in (4.0, 26.95):
    imp = impact()
    add(L, at, imp, 0.6)
    add(R, at, imp, 0.6)

# ---------- Fondus et normalisation ----------
fade_in = np.minimum(1, t_all / 0.8)
fade_out = np.clip((DUR - t_all) / 1.4, 0, 1)
L *= fade_in * fade_out
R *= fade_in * fade_out
peak = max(np.abs(L).max(), np.abs(R).max())
L, R = L / peak * 0.89, R / peak * 0.89

out = sys.argv[1] if len(sys.argv) > 1 else 'musique.wav'
data = (np.stack([L, R], axis=1) * 32767).astype('<i2')
with wave.open(out, 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(data.tobytes())
print('musique écrite :', out)
