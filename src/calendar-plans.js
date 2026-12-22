// Calendar event details stay in memory; look scheduling persists only a date and
// an optional opaque event fingerprint. Old looks continue to be readable.
import {validDate,eventKeyValid} from './calendar.js?v=10';
export function planLook(state,id,date='',eventKey=''){
 if(date&&!validDate(date))throw Error('Informe uma data válida.');
 if(eventKey&&(!date||!eventKeyValid(eventKey)))throw Error('Vínculo de evento inválido.');
 const next=structuredClone(state),look=next.looks.find(x=>x.id===id);
 if(!look)throw Error('O look não está mais disponível.');
 look.date=date;
 if(eventKey)look.calendarEventKey=eventKey;else delete look.calendarEventKey;
 return next;
}
export function upcomingPlans(looks,today){
 return looks.filter(look=>validDate(look.date)&&look.date>=today).slice().sort((a,b)=>a.date.localeCompare(b.date)||a.name.localeCompare(b.name));
}
export function plansForEvent(looks,event){return eventKeyValid(event?.key)?looks.filter(look=>look.calendarEventKey===event.key):[]}
