import React from 'react';
import {ArrowLeft,Bell,BellRing,Clock,MapPin,LogOut,CheckCheck} from 'lucide-react';
const types={arrival:{title:'Arrival reminder',Icon:MapPin},departure:{title:'Departure reminder',Icon:LogOut},hour:{title:'Seating reminder',Icon:Clock},reminder:{title:'Visit reminder',Icon:BellRing}};
export default function Notifications({items,onBack,onRead,onReadAll}){
 const unread=items.filter(item=>!item.read).length;
 return <section className="notificationScreen">
   <button className="notificationBack" onClick={onBack}><ArrowLeft size={21}/> Back</button>
   <div className="eyebrow">YOUR SEATABLE UPDATES</div>
   <h1>Notifications</h1>
   <p className="muted">Your seating and visit reminders, all in one place.</p>
   <div className="notificationToolbar"><h2>{unread?`${unread} unread`:'All caught up'}</h2><button className="notificationReadAll" onClick={onReadAll} disabled={!unread}><CheckCheck size={19}/> Mark all as read</button></div>
   {!items.length?<div className="notificationEmpty"><Bell size={36}/><h2>No notifications yet</h2><p className="muted">Arrival, seating and departure reminders will appear here.</p></div>:<div className="notificationList">{items.map(item=>{const {title,Icon}=types[item.type]||types.reminder;return <button key={item.id} className={'notificationItem '+(!item.read?'unread':'')} onClick={()=>onRead(item.id)} aria-label={`${title}. ${item.message}. ${item.read?'Read':'Unread. Mark as read'}`}><span className="notificationIcon"><Icon size={23}/></span><span className="notificationText"><strong>{title}</strong><span>{item.message}</span><time dateTime={new Date(item.time).toISOString()}>{new Date(item.time).toLocaleString('en-SG',{dateStyle:'medium',timeStyle:'short'})}</time></span>{!item.read&&<span className="notificationDot" aria-hidden="true"/>}</button>})}</div>}
 </section>
}
