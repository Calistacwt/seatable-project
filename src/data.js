export const zones=[{id:'A',name:'Front dining',hint:'Near main entrance',ids:[1,2,3]},{id:'B',name:'Central dining',hint:'Near food stalls',ids:[4,5,6]},{id:'C',name:'Rear dining',hint:'Near facilities',ids:[7,8]}];
export const tables=[1,3,5,6,7,8,10,12];
export const facilities=[{id:'toilet',name:'Accessible toilet',hint:'Beside the exit, opposite Zone C.'},{id:'exit',name:'Exit',hint:'At the rear, beside the toilet.'},{id:'entrance',name:'Entrance',hint:'At the front, near Zone A.'},{id:'wash',name:'Handwashing',hint:'In the facilities area.'},{id:'tray',name:'Tray return',hint:'Near the food stalls.'}];
export const key=(c,i)=>`${c.id}-A${i}`;
export const available=(c,seats,ids=[1,2,3,4,5,6,7,8])=>c.seatingEnabled===false?null:ids.filter(i=>!seats[key(c,i)]).length;
export const crowd=c=>c.crowd<45?'Low':c.crowd<75?'Moderate':'High';
export function distance(c,loc){if(!loc)return null;const r=Math.PI/180,a=Math.sin((c.lat-loc.latitude)*r/2)**2+Math.cos(loc.latitude*r)*Math.cos(c.lat*r)*Math.sin((c.lng-loc.longitude)*r/2)**2;return 6371*2*Math.asin(Math.sqrt(a));}
