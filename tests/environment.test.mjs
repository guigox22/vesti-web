import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeForecast,forecastURL} from '../src/recommendations.js';
import {environmentFor,sceneLighting,solarTime,weatherKind,environmentIcon} from '../src/environment.js';
const payload=(code=0)=>({timezone:'America/Sao_Paulo',current:{temperature_2m:25,weather_code:code,is_day:1},daily:{time:['2026-12-22'],temperature_2m_min:[19],temperature_2m_max:[29],weather_code:[95],sunrise:['2026-12-22T05:18'],sunset:['2026-12-22T18:55']}});
const at=time=>new Date('2026-12-22T'+time+':00-03:00');
test('uses exact sunrise and sunset in the API location time zone',()=>{
 const f=normalizeForecast(payload());
 for(const [time,phase] of [['04:00','night'],['05:00','dawn'],['08:30','day'],['18:25','dusk'],['22:10','night']])
  assert.equal(environmentFor(f,at(time)).phase,phase,time);
 assert.equal(environmentFor(f,at('12:00')).timezone,'America/Sao_Paulo');
});
test('all relevant WMO conditions have distinct scene types; daily event does not override current',()=>{
 for(const [code,kind] of [[0,'clear'],[1,'partly'],[2,'partly'],[3,'cloudy'],[45,'fog'],[48,'fog'],[51,'rain'],[61,'rain'],[67,'rain'],[82,'rain'],[71,'snow'],[86,'snow'],[95,'storm'],[99,'storm'],[null,'unknown'],[12,'unknown']])assert.equal(weatherKind(code),kind);
 const f=normalizeForecast(payload(0));assert.equal(f.days[0].code,95);assert.equal(environmentFor(f,at('12:00')).weather,'clear');
});
test('rain at night retains BOTH attributes; light is lower but characters stay readable',()=>{
 const e=environmentFor(normalizeForecast(payload(63)),at('23:10'));
 assert.equal(e.phase,'night');assert.equal(e.weather,'rain');assert.ok(sceneLighting(e).key<sceneLighting({phase:'day',weather:'clear'}).key);assert.ok(sceneLighting(e).hemisphere>0);
 assert.notEqual(environmentIcon(e),environmentIcon({phase:'night',weather:'clear'}));
});
test('invalid/missing solar information and timezone are safely handled',()=>{
 assert.equal(solarTime('2026-12-22T25:10','2026-12-22'),null);
 assert.equal(solarTime('2026-02-30T12:10','2026-02-30'),null);
 assert.equal(solarTime('2026-12-21T12:10','2026-12-22'),null);
 const f=normalizeForecast({...payload(),timezone:'not-a-zone'});
 assert.equal(f.timezone,null);
 const env=environmentFor(null,at('23:00'));assert.equal(env.weather,'unknown');assert.equal(env.phase,'night');assert.equal(env.precise,false);
 const noSun=normalizeForecast({...payload(),daily:{...payload().daily,sunrise:[],sunset:[]},current:{temperature_2m:20,weather_code:3,is_day:0}});
 assert.equal(environmentFor(noSun,at('12:00')).phase,'night');
});
test('forecast requests include daylight and solar times without extra location calls',()=>{
 const query=new URL(forecastURL(-23.55,-46.63)).searchParams;
 assert.ok(query.get('current').split(',').includes('is_day'));
 assert.ok(query.get('daily').split(',').includes('sunrise'));
 assert.ok(query.get('daily').split(',').includes('sunset'));
});
