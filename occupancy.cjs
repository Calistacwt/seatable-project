// Configured starting occupancy, not measured physical occupancy.
const OCCUPIED = 'configured-occupancy';
function hash(s){let h=2166136261;for(const ch of s)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;return h;}
function initialiseCentre(c,seats,seeded){
  const ids=Array.from({length:8},(_,i)=>`${c.id}-A${i+1}`);
  for(const id of ids)if(!Object.hasOwn(seats,id))seats[id]=null;
  if(seeded.has(c.id))return;
  const target=c.id==='maxwell'?3:Math.max(1,Math.min(8,Math.round(c.crowd/100*8)+(hash(c.id)%3-1)));
  const occupied=ids.filter(id=>seats[id]).length;
  const candidates=ids.filter(id=>!seats[id]&&(c.id!=='maxwell'||id!=='maxwell-A1')).sort((a,b)=>hash(a)-hash(b));
  for(const id of candidates.slice(0,Math.max(0,target-occupied)))seats[id]=OCCUPIED;
  seeded.add(c.id);
}
module.exports={initialiseCentre,OCCUPIED};
