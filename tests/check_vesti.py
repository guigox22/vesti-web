"""Valida os dois avatares modulares e a interface. Rode: python tests/check_vesti.py."""
from pathlib import Path
from html.parser import HTMLParser
from collections import Counter, defaultdict
import json, re, struct, shutil, subprocess

ROOT=Path(__file__).resolve().parents[1]
catalog={
    'head':{'original','scalp'},
    'hair':{'short','buzz','quiff','wavy','long','pony'},
    'top':{'tee','polo','hoodie'},
    'bottom':{'jeans','chino','shorts'},
    'footwear':{'boots','casual','runner'},
    'extension':{'jeans','chino'},
    'accessory':{'glasses','watch','necklace','cap','backpack'},
}
for stem in ['vesti_avatar_01','vesti_avatar_01_feminino']:
    data=(ROOT/f'src/assets/{stem}.glb').read_bytes()
    magic,version,total,length,chunk=struct.unpack_from('<5I',data)
    assert magic==0x46546C67 and version==2 and total==len(data) and chunk==0x4e4f534a
    glb=json.loads(data[20:20+length])
    assert len(glb['skins'])==1 and len(glb['skins'][0]['joints'])==23
    assert not any('uri' in i for i in glb['images']), 'Texturas devem estar no GLB'
    variants=defaultdict(set);count=0
    for node in glb['nodes']:
        if 'mesh' not in node: continue
        count+=1; assert 'skin' in node
        extras=node['extras'];assert extras['vesti_category']
        if 'vesti_variant_slot' in extras:
            variants[extras['vesti_variant_slot']].add(extras['vesti_variant'])
        for prim in glb['meshes'][node['mesh']]['primitives']:
            assert {'POSITION','JOINTS_0','WEIGHTS_0'} <= prim['attributes'].keys()
            mat=glb['materials'][prim['material']]
            if 'baseColorTexture' in mat.get('pbrMetallicRoughness',{}):assert 'TEXCOORD_0' in prim['attributes']
    assert dict(variants)==catalog,variants
    assert count==128,count
    assert (ROOT/f'modelagem/{stem}.blend').stat().st_size>100000
    print(f'OK {stem}: 23 ossos, {count} malhas skinned, todos os grupos de variantes')
for name in ['top','bottom','footwear']:
    assert (ROOT/f'src/assets/tints/{name}.jpg').read_bytes().startswith(b'\xff\xd8')
class Collector(HTMLParser):
    def __init__(self):
        super().__init__();self.ids=[];self.opts=defaultdict(set);self.accessories=set();self.navs=[];self.classes=set();self.select=None
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:self.ids.append(a['id'])
        self.classes.update(a.get('class','').split())
        if tag=='button' and 'data-page' in a:self.navs.append(a['data-page'])
        if tag=='select':self.select=a.get('id')
        if tag=='option' and self.select:self.opts[self.select].add(a.get('value'))
        if tag=='input' and 'data-accessory' in a:self.accessories.add(a['data-accessory'])
    def handle_endtag(self,tag):
        if tag=='select':self.select=None
html=(ROOT/'index.html').read_text(encoding='utf8')
parser=Collector();parser.feed(html)
assert not [k for k,v in Counter(parser.ids).items() if v>1]
assert parser.navs==['home','studio','styles','games','friends','account']
assert {'stage','scene-nav','stage-footer','entry-shell','entry-card'} <= parser.classes
assert {'entry','entry-google','entry-guest','entry-status','entry-retry'} <= set(parser.ids)
assert re.search(r'<main id="app"[^>]*hidden inert',html)
assert re.search(r'<a class="brand"[^>]*>Vesti</a>',html)
assert '<span>V.</span>' not in html
assert {'viewer','panel','panel-content','face-focus','style-dialog','style-form','style-name','motion','weather','wave','house-toggle','house-label','pet-open','explore-open','explore-overlay','explore-map','explore-exit','explore-reset','explore-joystick','explore-camera-reset','world-view'} <= set(parser.ids)
assert 'data-direction=' not in html
assert not any(x in parser.ids for x in ['page-armario','calendar-connect','wardrobe-form','model-file'])
js=(ROOT/'src/social-app.js').read_text(encoding='utf8')
assert "const models=STUDIO_MODELS" in js
assert "vesti_studio:'Masculino',vesti_studio_female:'Feminino'" in (ROOT/'src/avatar-account.js').read_text(encoding='utf8')
assert 'avatar-save-status' in html and 'account-import-dialog' in html
if shutil.which('node'):
    for file in (ROOT/'src').glob('*.js'):
        subprocess.run(['node','--check',str(file)],check=True)
print('OK: interface social, somente Studio masculino/feminino, IDs válidos.')
