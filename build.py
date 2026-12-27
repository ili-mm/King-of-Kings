import pathlib
s=pathlib.Path(__file__).parent/'src'
r=lambda n:(s/n).read_text(encoding='utf-8')
(s.parent/'index.html').write_text(r('shell.html').replace('/*SCRIPT*/',r('art.js')+r('game.js')),encoding='utf-8')
