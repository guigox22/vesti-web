import test from 'node:test';
import assert from 'node:assert/strict';
import {CALENDAR_SCOPE,GOOGLE_SCOPES,calendarRange,calendarEventsURL,normalizeEvent,fetchCalendar,createCalendarSession} from '../src/calendar.js';
import {planLook,upcomingPlans,plansForEvent} from '../src/calendar-plans.js';
import {emptyState,withWardrobeItem,withLook,openVestiStore} from '../src/storage.js';
import {IDBFactory} from 'fake-indexeddb';
const identity={sub:'test-sub',email:'user@example.test',email_verified:true};
const event={id:'event-1',summary:'Reunião',start:{dateTime:'2026-12-22T12:00:00Z'},end:{dateTime:'2026-12-22T13:00:00Z'}};
const allDay={id:'all-day',summary:'Festa',start:{date:'2026-12-23'},end:{date:'2026-12-24'}};
const response=(data,status=200)=>({ok:status>=200&&status<300,status,json:async()=>data});
const fixture=async(url,options)=>url.includes('userinfo')?response(identity):response({timeZone:'America/Sao_Paulo',items:[event,allDay]});
test('query uses primary Calendar, read-only scope, 30-day range, expanded recurring events and bounded fields',()=>{
 const range=calendarRange(new Date('2026-12-22T12:00:00Z')),url=new URL(calendarEventsURL(range,'page-2'));
 assert.equal(url.pathname,'/calendar/v3/calendars/primary/events');assert.equal(url.searchParams.get('singleEvents'),'true');
 assert.equal(url.searchParams.get('pageToken'),'page-2');assert.equal(url.searchParams.get('orderBy'),'startTime');
 assert.match(url.searchParams.get('fields'),/items\(id,summary,start,end,status\)/);
 assert.equal(GOOGLE_SCOPES,'openid email '+CALENDAR_SCOPE);assert.match(CALENDAR_SCOPE,/owned\.readonly$/);
 assert.equal((Date.parse(range.timeMax)-Date.parse(range.timeMin))/86400000,30);
});
test('normalizes time in calendar timezone, all-day dates without UTC shift, invalid and cancelled events',async()=>{
 const timed=await normalizeEvent(event,identity.sub,'America/Sao_Paulo'),day=await normalizeEvent(allDay,identity.sub,'America/Sao_Paulo');
 assert.equal(timed.date,'2026-12-22');assert.equal(timed.time,'09:00');
 assert.equal(day.date,'2026-12-23');assert.equal(day.allDay,true);
 assert.equal(await normalizeEvent({...event,status:'cancelled'},identity.sub,'UTC'),null);
 assert.equal(await normalizeEvent({id:'bad',start:{dateTime:'a'}},identity.sub,'UTC'),null);
 assert.notEqual(timed.key,(await normalizeEvent(event,'different-user','America/Sao_Paulo')).key);
 assert.equal(timed.key,(await normalizeEvent({...event,start:{dateTime:'2026-12-25T12:00:00Z'}},identity.sub,'America/Sao_Paulo')).key);
 assert.ok(!('id' in timed));assert.ok(!('sub' in timed));
});
test('API gets identity and paginated events with bearer token only, sorted and deduplicated',async()=>{
 const calls=[];const fetcher=async(url,options)=>{
  calls.push({url,options});
  if(url.includes('userinfo'))return response(identity);
  return new URL(url).searchParams.has('pageToken')?response({timeZone:'America/Sao_Paulo',items:[allDay,event]}):response({timeZone:'America/Sao_Paulo',items:[event],nextPageToken:'two'});
 };
 const result=await fetchCalendar({token:'mock-access-token',fetcher,expectedEmail:identity.email});
 assert.equal(result.events.length,2);assert.equal(result.events[0].title,'Reunião');
 assert.equal(result.limited,false);assert.equal(calls.length,3);
 for(const c of calls){assert.equal(c.options.headers.Authorization,'Bearer mock-access-token');assert.equal(c.options.method,'GET');assert.equal(c.options.cache,'no-store');assert.ok(!c.url.includes('mock-access-token'))}
});
test('different verified Google account stops before requesting events',async()=>{
 let calls=0;
 await assert.rejects(fetchCalendar({token:'t',expectedEmail:'other@example.test',fetcher:async()=>{calls++;return response(identity)}}),{code:'account'});
 assert.equal(calls,1);
});
test('API errors distinguish expired authorization, API disabled and temporary failures',async()=>{
 for(const [status,body,code] of [[401,{},'expired'],[403,{error:{errors:[{reason:'accessNotConfigured'}]}},'configuration'],[429,{},'retry']]){
  await assert.rejects(fetchCalendar({token:'t',fetcher:async(url)=>url.includes('userinfo')?response(identity):response(body,status)}),{code});
 }
});
const wait=async predicate=>{for(let i=0;i<100;i++){if(predicate())return;await new Promise(r=>setTimeout(r,5))}throw Error('Timed out')};
test('OAuth connects and refreshes only with granted read scope, clears state on disconnect',async()=>{
 let config,request;const oauth=()=>({initTokenClient(c){config=c;return {requestAccessToken(v){request=v}}},hasGrantedAllScopes:r=>r.scope.includes(CALENDAR_SCOPE)});
 const states=[],session=createCalendarSession({clientId:'public-id',oauth,fetcher:fixture,onChange:s=>states.push(s.status)});
 session.connect();assert.equal(config.include_granted_scopes,false);assert.equal(request.prompt,'select_account');
 config.callback({scope:CALENDAR_SCOPE,access_token:'fake',expires_in:120});await wait(()=>session.state.status==='connected');
 assert.equal(session.state.events.length,2);assert.equal(session.canRefresh,true);
 assert.ok(!JSON.stringify(session.state).includes('fake'));await session.refresh();assert.equal(session.state.status,'connected');
 session.disconnect();assert.equal(session.state.events.length,0);assert.equal(session.canRefresh,false);assert.equal(session.state.email,'');
});
test('declined permissions and late OAuth results after disconnect never fetch events',async()=>{
 let config,calls=0;const session=createCalendarSession({clientId:'id',oauth:()=>({initTokenClient(c){config=c;return {requestAccessToken(){}}}}),fetcher:async()=>{calls++;return response(identity)}});
 session.connect();config.callback({scope:'openid',access_token:'fake',expires_in:3600});assert.equal(session.state.status,'error');assert.equal(calls,0);
 session.connect();const late=config;session.disconnect();late.callback({scope:CALENDAR_SCOPE,access_token:'old',expires_in:3600});assert.equal(calls,0);assert.equal(session.state.events.length,0);
});
test('disconnect during event retrieval ignores late data',async()=>{
 let config,resolveEvents;const session=createCalendarSession({clientId:'id',oauth:()=>({initTokenClient(c){config=c;return {requestAccessToken(){}}}}),fetcher:async(url)=>url.includes('userinfo')?response(identity):new Promise(r=>resolveEvents=r)});
 session.connect();config.callback({scope:CALENDAR_SCOPE,access_token:'fake',expires_in:3600});await wait(()=>resolveEvents);session.disconnect();resolveEvents(response({items:[event],timeZone:'UTC'}));await new Promise(r=>setTimeout(r,20));
 assert.equal(session.state.status,'idle');assert.equal(session.state.events.length,0);
});
test('planning stores only date and hash, does not mutate original snapshot, supports date change and removal',async()=>{
 let state=withWardrobeItem(emptyState(),{id:'t',name:'Camiseta',category:'Parte de cima',style:'Casual',season:'Todas'});
 state=withLook(state,['t'],'Casual');const original=structuredClone(state),id=state.looks[0].id,e=await normalizeEvent(event,identity.sub,'UTC');
 let next=planLook(state,id,e.date,e.key);assert.deepEqual(state,original);assert.equal(next.looks[0].calendarEventKey,e.key);
 assert.deepEqual(next.looks[0].items,original.looks[0].items);assert.equal(plansForEvent(next.looks,e).length,1);
 assert.equal(upcomingPlans(next.looks,'2026-12-22').length,1);assert.equal(upcomingPlans(next.looks,'2026-12-23').length,0);
 assert.ok(!JSON.stringify(next).includes(event.summary));next=planLook(next,id,'2026-12-25');assert.equal(next.looks[0].calendarEventKey,undefined);
 next=planLook(next,id);assert.equal(next.looks[0].date,'');assert.equal(next.looks.length,1);assert.throws(()=>planLook(next,id,'2026-02-30'));assert.throws(()=>planLook(next,id,'2026-12-22','raw-id'));
});
test('existing IndexedDB version persists planning to same look after reopen',async()=>{
 const indexedDB=new IDBFactory(),getLegacy=()=>({getItem:()=>null});
 let store=await openVestiStore({indexedDB,getLegacy});
 const item={id:'t',name:'Camiseta',category:'Parte de cima',style:'Casual',season:'Todas'};
 await store.save(withWardrobeItem(store.state,item));await store.save(withLook(store.state,['t'],'Casual'));
 const id=store.state.looks[0].id;
 await store.save(planLook(store.state,id,'2026-12-23','a'.repeat(64)));store.close();
 store=await openVestiStore({indexedDB,getLegacy});assert.equal(store.state.looks[0].calendarEventKey,'a'.repeat(64));assert.equal(store.state.looks[0].date,'2026-12-23');store.close();
});
