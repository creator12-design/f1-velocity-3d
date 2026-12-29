const count=(value,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(value)&&value>=0&&value<=max?value:0
const record=value=>value&&typeof value==='object'&&!Array.isArray(value)?value:{}

export function readSave(key){
 const raw=localStorage.getItem(key)
 try{return JSON.parse(raw)}catch{
  // Preserve the first unreadable copy for manual recovery.
  if(!localStorage.getItem(key+':damaged'))localStorage.setItem(key+':damaged',raw)
  return null
 }
}
export function normalizeSave(input,tracks){
 const data=record(input),stage=count(data.cup?.stage,tracks.length)
 const races=count(data.stats?.races)
 const boards={}
 for(const track of tracks){
  const rows=data.boards?.[track]
  boards[track]=Array.isArray(rows)?rows.filter(row=>
   ['Quick Race','Championship','Time Trial'].includes(row?.mode)&&
   Number.isFinite(row.best)&&row.best>0&&row.best<1e7
  ).sort((a,b)=>a.best-b.best).slice(0,10):[]
 }
 return {boards,cup:{stage,points:count(data.cup?.points,25*stage)},
  stats:{races,wins:count(data.stats?.wins,races)},settings:record(data.settings)}
}
export function restore(fields,input){
 const saved=record(input)
 for(const field of fields){
  const v=saved[field.id]
  if(field.type==='checkbox'){
   if(typeof v==='boolean')field.checked=v
  }else if(typeof v==='string'||Number.isFinite(v)){
   if(field.options){
    if([...field.options].some(o=>o.value===String(v)))field.value=String(v)
   }else if(field.type==='color'&&/^#[a-f0-9]{6}$/i.test(v))field.value=v
   else if(field.type==='range'&&String(v).trim()&&Number.isFinite(+v)&&
    +v>=Number(field.min||0)&&+v<=Number(field.max||100))field.value=v
  }
 }
}
