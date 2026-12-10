# -*- coding: utf-8 -*-
"""把生成的产品图整理为扁平结构并写入 products.json 的 image 字段。

Agent 生成的图位于 assets/images/products/{id}/时间戳.png。
本脚本把它们统一移动为 assets/images/products/{id}.png，
并把 products.json 每件商品的 image 字段设为该路径。
"""
import json, io, os, glob, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROD_DIR = os.path.join(ROOT, 'assets', 'images', 'products')
PRODUCTS = os.path.join(ROOT, 'content', 'products.json')

items = json.load(io.open(PRODUCTS, encoding='utf-8'))
done, missing = [], []

for x in items:
    pid = x['id']
    srcdir = os.path.join(PROD_DIR, pid)
    target = os.path.join(PROD_DIR, pid + '.png')
    # 是否已整理过
    if os.path.exists(target):
        done.append(pid)
        x['image'] = 'assets/images/products/' + pid + '.png'
        continue
    # 在子目录里找生成的 png（按修改时间取最新一张，避免多张时取错）
    cands = glob.glob(os.path.join(srcdir, '*.png')) + glob.glob(os.path.join(srcdir, '*.jpg')) + glob.glob(os.path.join(srcdir, '*.webp'))
    cands = [c for c in cands if not os.path.basename(c).startswith('_tmp')]
    if cands:
        cands.sort(key=lambda p: os.path.getmtime(p), reverse=True)
        shutil.move(cands[0], target)
        done.append(pid)
        x['image'] = 'assets/images/products/' + pid + '.png'
    else:
        missing.append(pid)
        x['image'] = ''

with io.open(PRODUCTS, 'w', encoding='utf-8') as f:
    json.dump(items, f, ensure_ascii=False, indent=2)
    f.write('\n')

print('已接入图片:', len(done))
print('缺失:', len(missing))
if missing:
    print('缺失 id:', missing)
