import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {atmosphereProfile,cabinRainFloor,createSceneWeather} from '../src/scene-weather.js';
import {sceneViewport} from '../src/orbit-camera.js';

test('hour, sun, clouds, rain, storm, fog and snow share a single real-world palette',()=>{
 const clear=atmosphereProfile({phase:'day',weather:'clear'}),rain=atmosphereProfile({phase:'day',weather:'rain'}),storm=atmosphereProfile({phase:'day',weather:'storm'}),night=atmosphereProfile({phase:'night',weather:'clear'}),nightRain=atmosphereProfile({phase:'night',weather:'rain'});
 assert.notEqual(clear.top,night.top);assert.notEqual(clear.horizon,rain.horizon);
 assert.equal(clear.celestial,'sun');assert.equal(night.celestial,'moon');assert.equal(rain.celestial,null);
 assert.equal(rain.precipitation,'rain');assert.ok(storm.density>rain.density&&storm.speed>rain.speed&&storm.lights.key<rain.lights.key);
 assert.equal(nightRain.precipitation,'rain');assert.notEqual(nightRain.top,rain.top);
 assert.equal(atmosphereProfile({phase:'day',weather:'snow'}).precipitation,'snow');
 assert.ok(atmosphereProfile({phase:'day',weather:'fog'}).fog.far<rain.fog.far);
 assert.notEqual(atmosphereProfile({phase:'dawn',weather:'clear'}).horizon,atmosphereProfile({phase:'dusk',weather:'clear'}).horizon);
 const inside=atmosphereProfile({phase:'night',weather:'storm'},true);assert.equal(inside.precipitation,'none');assert.equal(inside.fog,null);assert.equal(inside.cloudCount,0);assert.ok(inside.lights.key>0);
});
test('roof rain floor is above the cabin and not over the pet or the pond',()=>{
 assert.ok(cabinRainFloor(3.25,-3.65)>3);assert.equal(cabinRainFloor(.85,.38),0);assert.equal(cabinRainFloor(-6.5,-6.5),0);
});
test('full canvas and mobile panel camera use valid, safe viewport values',()=>{
 assert.deepEqual(sceneViewport(390,844),{width:390,height:844,fraction:1,aspect:390/844,offsetY:0});
 const sheet=sceneViewport(390,844,430);assert.equal(sheet.offsetY,207);assert.equal(sheet.fraction,430/844);assert.equal(sheet.aspect,390/430);
 assert.equal(sceneViewport(390,844,0).fraction,.25);
});
test('regression: 3d selectors quote the numeric-leading value, explicitly remove old image and rain layer, and fill the stage',()=>{
 const css=readFileSync(new URL('../src/social.css',import.meta.url),'utf8');
 assert.doesNotMatch(css,/\[data-[\w-]+\s*=\s*\d/);
 assert.match(css,/#app \.stage\[data-render="3d"\] :is\(\.scene-sky,\.scene-haze,#weather-fx\)\{display:none!important\}/);
 assert.match(css,/#app \.stage\[data-render="3d"\] #viewer\{inset:0!important;display:block;width:100%;height:100%/);
 assert.match(css,/#app \.stage\[data-render="3d"\] #viewer canvas\{position:absolute;inset:0;width:100%;height:100%/);
 const workflow=readFileSync(new URL('../.github/workflows/deploy-pages.yml',import.meta.url),'utf8');assert.match(workflow,/orbit-camera,scene-weather,/);
 const app=readFileSync(new URL('../src/social-app.js',import.meta.url),'utf8');assert.match(app,/renderer\.setSize\(w,h,false\)/);assert.match(app,/atmosphere\.update\(paused\|\|reduced\.matches\?0:dt,camera\)/);
});
let THREE=null;try{THREE=await import('three')}catch{}
test('actual Three geometry: rain and snow are depth-tested world objects, roof-safe, animated and disabled indoors',{skip:!THREE},()=>{
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,.5,.06,105);camera.position.set(0,3,6);
 const key=new THREE.DirectionalLight(),hemi=new THREE.HemisphereLight();
 let seed=0x12345;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const weather=createSceneWeather(THREE,scene,{lights:{key,hemi},groundHeight:cabinRainFloor,random});
 weather.set({phase:'day',weather:'rain'});weather.update(0,camera);
 assert.equal(weather.rain.visible,true);assert.equal(weather.snow.visible,false);assert.equal(weather.rain.material.depthTest,true);
 const count=weather.rain.geometry.drawRange.count,attr=weather.rain.geometry.attributes.position;
 assert.equal(count,weather.profile().density*2);
 const data=Array.from(attr.array.slice(0,count*3));assert.ok(data.every(Number.isFinite));
 let roof=0;
 for(let i=0;i<count;i+=2){const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i);assert.ok(y>=cabinRainFloor(x,z));if(cabinRainFloor(x,z)>0)roof++}
 assert.ok(roof>0);
 weather.update(.05,camera);assert.notDeepEqual(Array.from(attr.array.slice(0,count*3)),data);
 const still=Array.from(attr.array.slice(0,count*3));
 // Pausing holds particle positions in place at the same camera position.
 weather.update(0,camera);assert.deepEqual(Array.from(attr.array.slice(0,count*3)),still);
 camera.position.set(11,6,-5);weather.update(.05,camera);assert.ok(weather.sky.position.equals(camera.position));
 for(let i=0;i<count;i+=2){assert.ok(Math.abs(attr.getX(i)-camera.position.x)<=13.0001);assert.ok(Math.abs(attr.getZ(i)-camera.position.z)<=13.0001)}
 weather.set({phase:'night',weather:'storm'});weather.update(.05,camera);assert.ok(weather.rain.geometry.drawRange.count>count);
 weather.set({phase:'day',weather:'snow'});weather.update(.05,camera);assert.equal(weather.rain.visible,false);assert.equal(weather.snow.visible,true);assert.ok(weather.snow.geometry.drawRange.count>0);
 weather.set({phase:'night',weather:'storm'},true);assert.equal(weather.root.visible,false);assert.equal(weather.rain.visible,false);assert.equal(scene.fog,null);
 weather.set({phase:'dusk',weather:'clear'});assert.equal(weather.root.visible,true);assert.equal(weather.snow.visible,false);assert.equal(scene.fog.far,64);
 weather.dispose();assert.ok(!scene.children.includes(weather.root));
});
test('actual Three projection: visible top-half panel moves the focus without cropping the canvas',{skip:!THREE},()=>{
 const camera=new THREE.PerspectiveCamera(42,390/844,.06,105),viewport=sceneViewport(390,844,430);
 camera.position.set(0,1,6);camera.lookAt(0,1,0);camera.updateMatrixWorld(true);camera.setViewOffset(390,844,0,viewport.offsetY,390,844);
 const p=new THREE.Vector3(0,1,0).project(camera);
 const pixelY=(1-p.y)*844/2;assert.ok(Math.abs(pixelY-215)<1e-8);
 camera.clearViewOffset();assert.ok(Math.abs(new THREE.Vector3(0,1,0).project(camera).y)<1e-9);
});
test('park uses same live atmosphere instead of permanently sunny scene',{skip:!THREE},async()=>{
 const {createExplorePark}=await import('../src/explore-park.js');const park=createExplorePark(THREE);
 const env={phase:'night',weather:'rain'};park.atmosphere.set(env);park.follow({x:2,z:3},.5,0,true);park.atmosphere.update(.05,park.camera);
 assert.equal(park.scene.background.getHex(),atmosphereProfile(env).horizon);assert.equal(park.atmosphere.rain.visible,true);assert.equal(park.atmosphere.profile().phase,'night');
});
