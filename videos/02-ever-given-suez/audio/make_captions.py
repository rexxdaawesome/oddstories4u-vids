import json, re
W = json.load(open('/home/user/oddstories4u-vids/videos/02-ever-given-suez/voice/words.json'))
w = []
for a, b, t in W:
    if t.strip() in ('–', '-', '—'):
        continue
    if t.startswith(',') and w:
        w[-1][1] = b; w[-1][2] += t; continue
    w.append([a, b, t])
for x in w:
    if x[2] == 'March,': x[0] = 8.0
    if x[1] - x[0] < 0.08: x[1] = x[0] + 0.08
# groups: <=3 words, <=15 chars, break after punctuation
groups, cur = [], []
for x in w:
    if cur and len(' '.join(y[2] for y in cur + [x])) > 14:
        groups.append(cur); cur = []
    cur.append(x)
    if len(cur) >= 3 or re.search(r'[.,?!]$', x[2]):
        groups.append(cur); cur = []
if cur: groups.append(cur)
# merge a lone short word into the next group when it would be a flash
def ts(t):
    t = max(0, t); h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f'{h}:{m:02d}:{s:05.2f}'
LIME = r'&H2DE6A8&'
hdr = """[Script Info]
ScriptType: v4.00+
PlayResX: 1440
PlayResY: 2560
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Archivo Black,120,&H00FFFFFF,&H00FFFFFF,&H00141414,&H80000000,0,0,0,0,100,100,2,0,1,10,5,5,60,60,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
ev = []
for gi, g in enumerate(groups):
    nxt = groups[gi + 1][0][0] if gi + 1 < len(groups) else 999
    gend = min(nxt, g[-1][1] + 0.35)
    for i, x in enumerate(g):
        s = x[0]
        e = g[i + 1][0] if i + 1 < len(g) else gend
        parts = []
        for j, y in enumerate(g):
            word = y[2].upper()
            if j == i:
                parts.append('{\\c' + LIME + '}' + word + '{\\c&HFFFFFF&}')
            else:
                parts.append(word)
        pop = r'{\fscx88\fscy88\t(0,90,\fscx100\fscy100)}' if i == 0 else ''
        ev.append(f'Dialogue: 0,{ts(s)},{ts(e)},Cap,,0,0,0,,{{\\an5\\pos(720,1830)}}{pop}' + ' '.join(parts))
open('caps/captions.ass', 'w').write(hdr + '\n'.join(ev) + '\n')
print(len(groups), 'groups'); print([' '.join(y[2] for y in g) for g in groups][:12])
