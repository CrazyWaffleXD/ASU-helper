#!/usr/bin/env python3
import pathlib

root = pathlib.Path(__file__).parent
template = (root / 'template.html').read_text(encoding='utf-8')
css = (root / 'style.css').read_text(encoding='utf-8')
js = (root / 'app.js').read_text(encoding='utf-8')

out = template.replace('/*__CSS__*/', '\n' + css + '\n').replace('/*__JS__*/', '\n' + js + '\n')
target = root.parent / 'index.html'
target.write_text(out, encoding='utf-8')
print(f'written {target} ({len(out)} bytes)')
