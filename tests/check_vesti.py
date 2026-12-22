"""Validação estática do asset Vesti Avatar 01. Executar da raiz: python tests/check_vesti.py."""
from pathlib import Path
from html.parser import HTMLParser
import json
import re
import struct
import shutil
import subprocess
from collections import Counter

ROOT=Path(__file__).resolve().parents[1]
data=(ROOT/'src/assets/vesti_avatar_01.glb').read_bytes()
magic,version,total,length,chunk=struct.unpack_from('<5I',data)
assert magic==0x46546C67 and version==2 and total==len(data) and chunk==0x4e4f534a
glb=json.loads(data[20:20+length])
assert len(glb['skins'])==1 and len(glb['skins'][0]['joints'])==23
assert not any('uri' in i for i in glb['images']), 'Texturas devem estar no próprio GLB'
cats=Counter()
for node in glb['nodes']:
    if 'mesh' not in node: continue
    assert 'skin' in node
    cats[node['extras']['vesti_category']]+=1
    for prim in glb['meshes'][node['mesh']]['primitives']:
        assert {'POSITION','JOINTS_0','WEIGHTS_0','TEXCOORD_0'} <= prim['attributes'].keys()
assert cats=={'body':5,'top':4,'bottom':6,'footwear':14},cats
for name in ['top','bottom','footwear']:
    assert (ROOT/f'src/assets/tints/{name}.jpg').read_bytes().startswith(b'\xff\xd8')
assert (ROOT/'modelagem/vesti_avatar_01.blend').stat().st_size>100000
class IdCollector(HTMLParser):
    def __init__(self):
        super().__init__();self.ids=[]
    def handle_starttag(self,tag,attrs):
        self.ids.extend(val for key,val in attrs if key=='id')
parser=IdCollector();parser.feed((ROOT/'index.html').read_text(encoding='utf8'))
assert not [k for k,v in Counter(parser.ids).items() if v>1]
js=(ROOT/'src/app.js').read_text(encoding='utf8')
# Static IDs used by the existing app and the new model controls.
found=set(re.findall(r"\$\('#([a-zA-Z][\w-]*)'\)",js))
assert not found-set(parser.ids),found-set(parser.ids)
for cat in ['top','bottom','footwear']:
    assert f'vesti-color-{cat}' in parser.ids and f'vesti-source-{cat}' in parser.ids
if shutil.which('node'):
    for file in ['src/app.js','src/vesti-avatar.js']:
        subprocess.run(['node','--input-type=module','--check'],input=(ROOT/file).read_bytes(),check=True)
print(f'OK: 23 ossos, {sum(cats.values())} malhas skinned, texturas embutidas, três categorias de roupa e IDs válidos.')
