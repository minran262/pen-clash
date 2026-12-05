"""把用户给的图裁成圆角图标：512（商店/README）+ 192（miniapp 用）。
主体偏右下，留了一点黑底，所以先按内容裁掉多余黑边，再居中、加圆角、缩放到目标尺寸。
"""
import os
from PIL import Image, ImageDraw, ImageChops

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, "assets", "logo_src.png")

img = Image.open(SRC).convert("RGBA")
w, h = img.size
print("src", w, h)

# 1) 找非黑区域（黑底=接近纯黑），裁掉多余黑边
rgb = img.convert("RGB")
gray = rgb.convert("L")
mask = gray.point(lambda v: 255 if v > 18 else 0)
bbox = mask.getbbox()
print("bbox", bbox)
if bbox:
    # 稍微外扩一点，避免切到描边
    pad = 8
    l = max(0, bbox[0] - pad)
    t = max(0, bbox[1] - pad)
    r = min(w, bbox[2] + pad)
    b = min(h, bbox[3] + pad)
    img = img.crop((l, t, r, b))
print("cropped", img.size)

# 2) 缩放到正方形画布（contain），背景用图片自身的角落色？
# 这里用深色背景更接近应用主题：取整图平均底色
cw, ch = img.size
side = max(cw, ch)
canvas = Image.new("RGBA", (side, side), (11, 12, 14, 255))
canvas.paste(img, ((side - cw) // 2, (side - ch) // 2), img)
square = canvas


def rounded(im: Image.Image, radius_ratio: float) -> Image.Image:
    """生成圆角蒙版并应用（radius 相对边长的比例）。"""
    size = im.size[0]
    r = int(size * radius_ratio)
    mask = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(mask)
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=r, fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(im, (0, 0), mask)
    return out


for size, name in ((512, "logo-512.png"), (192, "icon.png"), (256, "logo-256.png")):
    s = square.resize((size, size), Image.LANCZOS)
    out = rounded(s, 0.225)  # ≈ iOS/PStore 的圆角比例
    dst = os.path.join(ROOT, name)
    out.save(dst, "PNG")
    print("wrote", dst, os.path.getsize(dst))

# 给 README 用的宽版（左图右字占位：先只出方形）
print("done")
