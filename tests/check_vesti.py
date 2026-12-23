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
parser=Collector();parser.feed((ROOT/'index.html').read_text(encoding='utf8'))
assert not [k for k,v in Counter(parser.ids).items() if v>1]
assert parser.opts['avatar-choice']=={'vesti','vesti_female','vesti_studio','vesti_studio_female'}
assert parser.accessories==catalog['accessory']
assert 'manual-avatar-options' not in parser.ids
assert parser.navs==['inicio','provador','armario','looks','agenda','amigos']
assert {'home-stage','floating-nav','scene-caption'} <= parser.classes
assert 'sidebar' not in parser.classes
assert {'mini-three','home-reset','open-today','account-menu','daily-overview','look-dialog','look-form','look-context','look-submit','account-sync-status','cloud-import','cloud-refresh','looks-storage-note','wardrobe-storage-note','recommendation-date','recommendation-occasion','recommendation-grid','weather-location','weather-refresh','forecast-range','calendar-connect','calendar-events','calendar-refresh','calendar-disconnect','agenda-plans','home-agenda-list','plan-dialog','plan-form','plan-date','plan-look','home-motion','face-focus','face-motion','face-editor','face-editor-title','face-field-groups','open-face-editor','reset-face','save-face','face-eye-color','home-stage','scene-weatherfx'} <= set(parser.ids)
for cat in ['hair','top','bottom','footwear']:
    assert f'vesti-color-{cat}' in parser.ids and f'vesti-source-{cat}' in parser.ids
    assert parser.opts[f'vesti-choice-{cat}']==catalog[cat]|({'original','bald','sidepart','pixie','bob','curly','afro','bun','braids','longwave','fringe'} if cat=='hair' else set())
js=(ROOT/'src/app.js').read_text(encoding='utf8')
found=set(re.findall(r"\$\('#([a-zA-Z][\w-]*)'\)",js))
assert not found-set(parser.ids),found-set(parser.ids)
for filename in ['casual-walker-lod1.glb','hiker-lod1.glb']:
    assert filename not in js
if shutil.which('node'):
    for file in ['src/app.js','src/vesti-avatar.js','src/storage.js','src/wardrobe-3d.js','src/avatar-config.js','src/look-snapshot.js','src/cloud-store.js','src/cloud-auth.js','src/cloud-config.js','src/recommendations.js','src/calendar.js','src/calendar-plans.js','src/environment.js','src/idle-motion.js','src/facial-motion.js','src/face-geometry.js','src/face-customization.js','src/face-detail.js','src/face-jaw.js','src/stylized-avatar.js','src/studio-config.js']:
        subprocess.run(['node','--input-type=module','--check'],input=(ROOT/file).read_bytes(),check=True)
print('OK: apenas dois presets, controles e IDs válidos.')
