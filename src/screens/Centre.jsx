import React from "react";
import {
  Accessibility,
  ArrowLeft,
  ArrowRight,
  Heart,
  ScanLine,
  Users,
} from "lucide-react";
import { zones, facilities, available, crowd } from "../data";
import { facilityIcons } from "../components/UI";
export default function Centre({ app, c }) {
  const zone = app.zoneModal?.id || "";
  const count = available(c, app.state.seats);
  function selectZone(z) {
    app.openZoneModal(z);
  }
  return (
    <>
      <div className="topline">
        <button
          className="iconButton"
          aria-label="Back"
          onClick={() => app.go("home")}
        >
          <ArrowLeft />
        </button>
        <span>Centre details</span>
        <button
          className="iconButton"
          aria-label="Toggle favourite"
          onClick={() => app.toggleSaved(c.id)}
        >
          <Heart fill={app.saved.includes(c.id) ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="eyebrow">SINGAPORE · DINING DIRECTORY</div>
      <h1>{c.name}</h1>
      <p className="muted">{c.address}</p>
      {c.seatingEnabled === false ? (
        <section className="ticket">
          <h2>Seating data unavailable</h2>
          <p>
            Accessible seating, crowd levels and indoor layout have not been
            verified for this centre.
          </p>
          <a
            className="primary"
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.name + " " + c.address)}`}
            target="_blank"
            rel="noreferrer"
          >
            Get directions <ArrowRight />
          </a>
        </section>
      ) : (
        <>
          <section className="ticket">
            <div className="ticketTop">
              <span>Wheelchair spaces</span>
              <Accessibility size={32} />
            </div>
            <div className="big">
              {String(count).padStart(2, "0")} <span>of 8 available</span>
            </div>
            <div className="meter">
              {Array.from({ length: 8 }, (_, i) => (
                <i key={i} className={i < count ? "filled" : ""} />
              ))}
            </div>
            <div className="ticketBottom">
              <Users size={19} />
              <span>{crowd(c)} crowd estimate</span>
              <b>{c.crowd}%</b>
            </div>
          </section>
          <div className="sectionHead">
            <h2>Centre directory</h2>
            <span>GROUND FLOOR</span>
          </div>
          <p className="muted">
            Select a seating zone. Facilities are shown for reference.
          </p>
          <div className={`directory layout-${c.layout || "classic"}`}>
            <div className="stalls">FOOD STALLS</div>
            <div className="mapGrid">
              {zones.map((z) => {
                const n = available(c, app.state.seats, z.ids);
                return (
                  <button
                    key={z.id}
                    className={
                      "mapZone " +
                      (n ? "free" : "full") +
                      (zone === z.id ? " highlight" : "")
                    }
                    aria-haspopup="dialog"
                    onClick={() => selectZone(z)}
                  >
                    <span>ZONE {z.id}</span>
                    <div>
                      <strong>{n}</strong>
                      <Accessibility />
                    </div>
                    <span>{n ? "Available" : "All occupied"}</span>
                  </button>
                );
              })}
              <div className="mapFacility staticFacility">
                <Accessibility />
                <b>Accessible toilet</b>
              </div>
            </div>
            <div className="walkway">MAIN WALKWAY</div>
            <div className="mapEnds">
              {[facilities[2], facilities[1]].map((f) => {
                const Icon = facilityIcons[f.id];
                return (
                  <div key={f.id} className="staticFacility">
                    <Icon />
                    {f.name}
                  </div>
                );
              })}
            </div>
          </div>
       
          <button className="primary" onClick={() => app.openScan("")}>
            <ScanLine /> Scan seat QR code <ArrowRight />
          </button>
        </>
      )}
    </>
  );
}
