import test from 'node:test';
import assert from 'node:assert/strict';
import {forecastURL,normalizeForecast,weatherDescription,nextDates,climateFor,recommendOutfits} from '../src/recommendations.js';
import {representationFor} from '../src/wardrobe-3d.js';
const item=(id,category,style,season,v,color='preto')=>({id,name:id,category,style,season,color,representation:representationFor(category,v)});
const wardrobe=[
 item('camiseta','Parte de cima','Casual','Verão','tee'),
 item('polo','Parte de cima','Social','Todas','polo'),
 item('moletom','Agasalho','Casual','Inverno','hoodie'),
 item('bermuda','Parte de baixo','Casual','Verão','shorts'),
 item('chino','Parte de baixo','Social','Todas','chino'),
 item('jeans','Parte de baixo','Casual','Inverno','jeans'),
 item('tenis','Calçado','Casual','Todas','casual'),
 item('bota','Calçado','Elegante','Inverno','boots'),
 item('relogio','Acessório','Social','Todas','watch'),
 item('oculos','Acessório','Casual','Verão','glasses')
];
const hot={min:23,max:34,rain:0,code:0},cold={min:7,max:16,rain:80,code:63};
const ids=outfit=>outfit.items.map(i=>i.id);
test('hot weather favors actual summer pieces and excludes overwarming coat',()=>{
 const r=recommendOutfits(wardrobe,hot);assert.equal(r.climate.type,'hot');
 assert.deepEqual(ids(r.outfits[0]),['camiseta','bermuda','tenis','oculos']);
});
test('cold rain prioritizes warm pieces without claiming waterproofness',()=>{
 const r=recommendOutfits(wardrobe,cold);assert.equal(r.climate.type,'cold');assert.equal(r.climate.rain,true);
 assert.deepEqual(ids(r.outfits[0]).slice(0,3),['moletom','jeans','bota']);
 assert.match(r.climate.text,/guarda-chuva/);
 assert.ok(!r.climate.text.includes('impermeável'));
});
test('occasion changes the prioritization on the same forecast',()=>{
 const day={min:19,max:25,rain:10,code:2};
 const work=recommendOutfits(wardrobe,day,'trabalho');
 assert.deepEqual(ids(work.outfits[0]).slice(0,2),['polo','chino']);
 assert.equal(ids(work.outfits[0]).at(-1),'relogio');
 assert.notDeepEqual(ids(work.outfits[0]),ids(recommendOutfits(wardrobe,day,'rotina').outfits[0]));
});
test('no forecast uses style only, not invented temperature or rainfall',()=>{
 const r=recommendOutfits(wardrobe,null,'trabalho');assert.equal(r.climate.type,'unknown');assert.match(r.climate.text,/Sem previsão/);assert.equal(r.climate.rain,false);
 assert.equal(ids(r.outfits[0])[0],'polo');
});
test('empty and partial wardrobes expose missing slots without inventing items',()=>{
 assert.deepEqual(recommendOutfits([],hot).outfits,[]);
 const lone=wardrobe.find(i=>i.id==='bermuda'),r=recommendOutfits([lone],hot);
 assert.equal(r.outfits.length,1);assert.deepEqual(ids(r.outfits[0]),['bermuda']);
 assert.deepEqual(r.missing,['Parte de cima','Calçado']);
});
test('accessory-only wardrobe cannot generate an outfit',()=>assert.deepEqual(recommendOutfits([wardrobe.at(-1)],hot).outfits,[]));
test('up to 3 distinct combinations, at most one top or coat, no mutations',()=>{
 const original=structuredClone(wardrobe),r=recommendOutfits(wardrobe,cold);
 assert.equal(r.outfits.length,3);
 const keys=r.outfits.map(o=>JSON.stringify(o.items.filter(i=>i.category!=='Acessório').map(i=>i.id)));
 assert.equal(new Set(keys).size,keys.length);
 for(const o of r.outfits){
  assert.equal(o.items.filter(i=>['Parte de cima','Agasalho'].includes(i.category)).length,1);
  assert.equal(o.items.filter(i=>i.category==='Acessório').length<=1,true);
  for(const i of o.items)assert.ok(wardrobe.some(w=>w.id===i.id));
 }
 assert.deepEqual(wardrobe,original);
});
test('unlinked pieces are kept, not represented as exact 3D clothing',()=>{
 const r=recommendOutfits([{...wardrobe[0],representation:null}],hot);assert.equal(r.outfits[0].unlinked,1);
});
test('forecast decoding ignores invalid rows, null rain and invalid current',()=>{
 const r=normalizeForecast({daily:{time:['2026-12-22','bad','2026-12-23','2026-12-24'],temperature_2m_min:[19,0,20,null],temperature_2m_max:[27,1,31,25],precipitation_probability_max:[null,0,65,0],weather_code:[2,1,95,0]},current:{temperature_2m:null}});
 assert.equal(r.days.length,2);assert.equal(r.days[0].rain,null);assert.equal(r.days[1].rain,65);assert.equal(r.current,null);
 assert.throws(()=>normalizeForecast({daily:{time:[]}}));
});
test('Open-Meteo forecast request includes date, current and precipitation variables',()=>{
 const u=new URL(forecastURL(-23.55,-46.63));assert.equal(u.hostname,'api.open-meteo.com');assert.equal(u.searchParams.get('timezone'),'auto');assert.equal(u.searchParams.get('forecast_days'),'7');assert.match(u.searchParams.get('daily'),/precipitation_probability_max/);assert.throws(()=>forecastURL(100,0));
});
test('date arithmetic and WMO descriptions handle year and weather code boundaries',()=>{
 assert.deepEqual(nextDates('2026-12-31',3),['2026-12-31','2027-01-01','2027-01-02']);
 assert.deepEqual(nextDates('2026-02-30'),[]);
 assert.equal(weatherDescription(71),'Neve');assert.equal(weatherDescription(45),'Nevoeiro');assert.equal(weatherDescription(null),'Condição não informada');
 assert.equal(climateFor({min:14,max:26,rain:0,code:0}).type,'variable');
});
