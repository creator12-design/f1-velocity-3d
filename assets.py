"""Generate the game's own stylized V icon and WebP texture tiers for release."""
from pathlib import Path
from PIL import Image, ImageDraw

root=Path('public')
for n in (192,512):
    canvas=Image.new('RGB',(1024,1024),'#0b0f1b')
    draw=ImageDraw.Draw(canvas)
    for y in range(1024):
        draw.line((0,y,1024,y),(11+y//100,15+y//120,27+y//70))
    for color,points in [
        ('#ff2149',[(104,280),(302,280),(420,563),(646,280),(864,280),(459,762),(321,762)]),
        ('#ffffff',[(548,762),(869,379),(933,379),(612,762)]),
        ('#ff2149',[(82,175),(476,175),(433,225),(82,225)])]:
        draw.polygon(points,fill=color)
    canvas.resize((n,n),Image.Resampling.LANCZOS).save(root/f'velocity-{n}.png')
for name in ('road','grass','clouds','gravel'):
    with Image.open(root/f'{name}.png') as source:
        source.save(root/f'{name}.webp',quality=88,method=6)
        source.thumbnail((256,256))
        source.save(root/f'{name}-small.webp',quality=74,method=6)
