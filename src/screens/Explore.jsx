import React, { useState } from "react";
import {
  MapPin,
  Search,
  Heart,
  ArrowRight,
  Accessibility,
  Users,
} from "lucide-react";
import { available, crowd, distance } from "../data";
export default function Explore({ app, savedOnly = false }) {
  const [query, Q] = useState(""),
    [only, O] = useState(false),
    [nearby, Near] = useState(true);
  let list = app.state.centres.filter(
    (c) =>
      (!savedOnly || app.saved.includes(c.id)) &&
      `${c.name} ${c.address}`.toLowerCase().includes(query.toLowerCase()) &&
      (!only || available(c, app.state.seats) > 0),
  );
  if (app.loc) {
    list.sort((a, b) => distance(a, app.loc) - distance(b, app.loc));
    if (nearby && !savedOnly)
      list = list.filter((c) => distance(c, app.loc) <= 3);
  } else list.sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <section className="welcome">
        <div className="eyebrow">THE ACCESSIBLE DINING GUIDE</div>
        <h1>{savedOnly ? "Your favourites." : "A place for everyone."}</h1>
        <p className="muted">Discover a comfortable place to dine.</p>
      </section>
      {!savedOnly && (
        <button className="location" onClick={app.locate}>
          <MapPin />
          {app.loc ? "Location enabled" : "Use my location"}
        </button>
      )}
      <label className="search">
        <Search />
        <input
          value={query}
          onChange={(e) => Q(e.target.value)}
          placeholder="Search hawker centres"
          aria-label="Search hawker centres"
        />
      </label>
     
      {!savedOnly && app.loc && (
        <div className="browseModes">
          <button aria-pressed={nearby} onClick={() => Near(true)}>
            Nearby · 3 km
          </button>
          <button aria-pressed={!nearby} onClick={() => Near(false)}>
            All Singapore
          </button>
          <button onClick={app.stopLocation}>Disable location</button>
        </div>
      )}
      {app.state.catalogue && (
        <p className="fine" role="status">
          {app.state.catalogue.message}
        </p>
      )}
      <h2>
        {savedOnly
          ? "Your favourites"
          : app.loc && nearby
            ? "Nearby centres"
            : "All hawker centres"}
      </h2>
      <p className="muted">{list.length} centres</p>
      {list.map((c, index) => (
        <article className="centre" key={c.id}>
          <div className="poster">
            <div className="posterGrid" />
            <span className="eyebrow">DINING DIRECTORY</span>
            <span className="posterNumber">
              {String(index + 1).padStart(2, "0")}
            </span>
            <button
              className={"save " + (app.saved.includes(c.id) ? "selected" : "")}
              aria-label={
                app.saved.includes(c.id) ? "Remove favourite" : "Save favourite"
              }
              onClick={() => app.toggleSaved(c.id)}
            >
              <Heart
                fill={app.saved.includes(c.id) ? "currentColor" : "none"}
              />
            </button>
          </div>
          <div className="centreBody">
            <h2>{c.name}</h2>
            <p className="muted">
              {c.address}
              {app.loc ? ` · ${distance(c, app.loc).toFixed(1)} km` : ""}
            </p>
            {c.seatingEnabled === false ? (
              <p className="muted">Seating and crowd data not yet available.</p>
            ) : (
              <div className="metrics">
                <div>
                  <Accessibility />
                  <strong>
                    {available(c, app.state.seats)} <small>/ 8</small>
                  </strong>
                  <span>Spaces available</span>
                </div>
                <div>
                  <Users />
                  <strong>{c.crowd}%</strong>
                  <span>{crowd(c)} crowd estimate</span>
                </div>
              </div>
            )}
            <button className="primary" onClick={() => app.open(c.id)}>
              Explore centre <ArrowRight />
            </button>
          </div>
        </article>
      ))}
      {!list.length && (
        <p className="muted">
          No matching centres. Try All Singapore or change your search.
        </p>
      )}
    </>
  );
}
