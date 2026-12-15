import sys
from PIL import Image, ImageDraw
prefix, frames, out = sys.argv[1], sys.argv[2].split(','), sys.argv[3]
cols = int(sys.argv[4]) if len(sys.argv) > 4 else 6
ims = [Image.open(f"{prefix}{f}.jpg").resize((270, 480)) for f in frames]
rows = (len(ims) + cols - 1) // cols
S = Image.new("RGB", (cols * 274, rows * 500), "white"); d = ImageDraw.Draw(S)
for i, (im, f) in enumerate(zip(ims, frames)):
    x, y = (i % cols) * 274, (i // cols) * 500
    S.paste(im, (x + 2, y + 2)); d.text((x + 6, y + 484), f"f{f}  {int(f)/30:.1f}s", fill="black")
S.save(out, quality=88)
