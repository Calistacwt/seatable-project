import React,{useEffect,useRef} from 'react';
import {X} from 'lucide-react';
import Scan from '../screens/Scan';
export default function SeatScanModal({app,target,close}){
 const ref=useRef(null);
 useEffect(()=>{const dialog=ref.current;dialog.show();dialog.querySelector("button")?.focus({preventScroll:true});return()=>{if(dialog.open)dialog.close();};},[]);
 return <div className="seatScanOverlay" onKeyDown={e=>{if(e.key==='Escape'&&!app.busy){e.preventDefault();close();}}}><div className="seatScanBackdrop" aria-hidden="true"/><dialog ref={ref} className="seatScanModal" aria-modal="true" aria-labelledby="seatScanTitle" onCancel={e=>{e.preventDefault();if(!app.busy)close();}}>
  <div className="modalHeading"><div><div className="eyebrow">SEAT CHECK-IN</div><h2 id="seatScanTitle">{target.name}</h2><p className="muted">{target.hint}</p></div><button className="iconButton" autoFocus aria-label="Close scanner" disabled={app.busy} onClick={close}><X/></button></div>
  <Scan app={app} target={target}/>
 </dialog></div>;
}
