import os, glob
from PIL import Image
src = r'C:/Users/ENG_ZIAD/Desktop/shots7'
out = os.path.join(src, 'prev')
os.makedirs(out, exist_ok=True)
for f in glob.glob(os.path.join(src, '*.png')):
    im = Image.open(f)
    im = im.resize((im.width // 2, im.height // 2))
    im.convert('RGB').save(os.path.join(out, os.path.basename(f)), quality=80)
print('done', len(glob.glob(os.path.join(out, '*.png'))))
