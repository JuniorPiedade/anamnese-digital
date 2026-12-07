export const zone='America/Bahia';
export function localDay(now=new Date()){return new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(now)}
export function validDay(day:string){return /^\d{4}-\d{2}-\d{2}$/.test(day)&&day>='2000-01-01'&&day<='2099-12-31'&&!Number.isNaN(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day}
export function addDays(day:string,n:number){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
export function monthShift(day:string,n:number){const d=new Date(day.slice(0,7)+'-01T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);return d.toISOString().slice(0,10)}
export function startOfDay(day:string){return day+'T03:00:00.000Z'}
export function formatTime(value:string){return new Intl.DateTimeFormat('pt-BR',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(value))}
export function formatDay(day:string){return new Intl.DateTimeFormat('pt-BR',{timeZone:'UTC',weekday:'long',day:'numeric',month:'long'}).format(new Date(day+'T12:00:00Z'))}
