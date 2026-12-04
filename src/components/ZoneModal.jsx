import React, {useEffect, useRef} from 'react';
import {X, Accessibility, ScanLine} from 'lucide-react';
import {available, key, tables} from '../data';
import {TableArt, Status} from './UI';

export default function ZoneModal({app,c,zone,suspended,close}) {
  const panel = useRef(null);
  const opener = useRef(document.activeElement);
  useEffect(()=>()=>{const el=opener.current;requestAnimationFrame(()=>{if(el?.isConnected&&!el.closest('[inert]'))el.focus({preventScroll:true})})},[]);
  useEffect(()=>{if(!suspended)panel.current?.querySelector('button')?.focus({preventScroll:true})},[suspended]);
  function handleKey(e){
    if(e.key==='Escape'&&!app.busy){e.preventDefault();close();}
    if(e.key==='Tab'){
      const nodes=Array.from(panel.current.querySelectorAll('button:not(:disabled),[href],input:not(:disabled),[tabindex="0"]'));
      const first=nodes[0],last=nodes[nodes.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}
    }
  }
  const count=available(c,app.state.seats,zone.ids);
  return <div className="zoneOverlay" inert={suspended} aria-hidden={suspended||undefined} onKeyDown={handleKey}>
    <div className="seatScanBackdrop" aria-hidden="true" onClick={()=>!app.busy&&close()}/>
    <section ref={panel} className="zoneSheet" role="dialog" aria-modal={!suspended} aria-labelledby="zoneSheetTitle">
      <div className="zoneSheetHandle" aria-hidden="true"/>
      <div className="zoneSheetHeader">
        <div className="modalHeading"><div><div className="eyebrow">ZONE {zone.id} · {c.name}</div><h2 id="zoneSheetTitle">Find a table</h2><p className="muted">{zone.name} · {zone.hint}</p></div><button className="iconButton" aria-label="Close seating area" disabled={app.busy} onClick={close}><X/></button></div>
        <div className="zoneSheetCount" role="status"><Accessibility size={25}/><strong>{count} of {zone.ids.length} available</strong></div>
      </div>
      <div className="zoneSheetBody">
        {zone.ids.map(i=>{const seat=key(c,i),v=app.state.seats[seat],status=v===app.user?'mine':v?'occupied':'available',name=`Table ${String(tables[i-1]).padStart(2,'0')}`;
          return <article className="tableCard" key={seat}><TableArt number={tables[i-1]} status={status}/><div><h3>{name}</h3><Status status={status}/><p className="muted">1 wheelchair space · 5 companion seats</p><button className="outline" disabled={status==='occupied'||app.busy} onClick={()=>status==='mine'?app.changeSeat(seat,'out'):app.openSeatModal({seat,name,hint:`Zone ${zone.id} · ${zone.hint}`})}>{status==='mine'?'Release seat':<><ScanLine size={18}/> Find this table</>}</button></div></article>
        })}
        {zone.ids.length===0&&<p className="muted">No accessible spaces configured for this zone.</p>}
      </div>
      <p className="fine zoneSheetFoot">Selecting a table does not reserve a seat. Scan its QR code when seated.</p>
    </section>
  </div>;
}
