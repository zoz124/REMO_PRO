from PIL import Image
for name in ['after-3-seal', 'before-3-seal']:
    im = Image.open(rf'C:/Users/ENG_ZIAD/Desktop/shots7/{name}.png')
    w, h = im.size
    cx, cy = w // 2, int(h * 0.505)
    box = (cx - 320, cy - 220, cx + 320, cy + 220)
    im.crop(box).save(rf'C:/Users/ENG_ZIAD/Desktop/shots7/prev/{name}-crop.png')
print('ok')
