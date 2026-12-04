import React, { useEffect, useState, useRef } from "react";
import { Armchair, Bell, Wifi, BatteryFull, Signal } from "lucide-react";
import Explore from "./screens/Explore";
import Centre from "./screens/Centre";
import Scan from "./screens/Scan";
import SeatScanModal from "./components/SeatScanModal";
import ZoneModal from "./components/ZoneModal";
import Activity from "./screens/Activity";
import Settings from "./screens/Settings";
import Notifications from "./screens/Notifications";
import { Nav } from "./components/UI";
import { distance } from "./data";
function read(k, d) {
  try {
    return JSON.parse(localStorage.getItem("seatable-" + k)) ?? d;
  } catch {
    return d;
  }
}
function write(k, v) {
  try {
    localStorage.setItem("seatable-" + k, JSON.stringify(v));
  } catch {}
}
function useStored(k, d) {
  const [v, S] = useState(() => read(k, d));
  useEffect(() => write(k, v), [k, v]);
  return [v, S];
}
export default function App() {
  const [user] = useState(() => {
    let u = read("user", null);
    if (!u) {
      u =
        globalThis.crypto?.randomUUID?.() ||
        "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) =>
          (c === "x"
            ? (Math.random() * 16) | 0
            : (Math.random() * 4) | 8
          ).toString(16),
        );
      write("user", u);
    }
    return u;
  });
  const [state, S] = useState({ centres: [], seats: {} }),
    [connected, Conn] = useState(false),
    [page, P] = useState("home"),
    [selected, Sel] = useState(""),
    [scanCode, Code] = useState(""),
    [seatModal, setSeatModal] = useState(null),
    [zoneModal, setZoneModal] = useState(null),
    [loc, L] = useState(null),
    [saved, Save] = useStored("saved", []),
    [history, H] = useStored("history", []),
    [fontSize, setFontSize] = useStored(
      "font-size",
      read("large", false) ? 20 : 17,
    ),
    [contrast, setContrast] = useStored("contrast", false),
    [reminders, setReminders] = useStored("reminders", true),
    [notifications, setNotifications] = useStored("notifications", []),
    [notice, N] = useState(""),
    [busy, B] = useState(false);
  const previousPage = useRef("home");
  const main = useRef(null),
    watch = useRef(null),
    timer = useRef(null),
    arrived = useRef(new Set());
  const mine = Object.keys(state.seats).find((k) => state.seats[k] === user);
  function toast(t) {
    N(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => N(""), 6000);
  }
  useEffect(() => {
    let alive = true;
    fetch("/api/state")
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((s) => {
        if (alive) S(s);
      })
      .catch(() => {
        if (alive) N("Backend unavailable. Start the server and reload.");
      });
    const events = new EventSource("/api/events");
    events.onopen = () => Conn(true);
    events.onmessage = (e) => {
      try {
        S(JSON.parse(e.data));
        Conn(true);
      } catch {}
    };
    events.onerror = () => Conn(false);
    const code = new URLSearchParams(location.search).get("seat");
    if (code) {
      Code(code);
      P("scan");
    }
    return () => {
      alive = false;
      events.close();
      if (watch.current !== null)
        navigator.geolocation.clearWatch(watch.current);
      clearTimeout(timer.current);
    };
  }, []);
  function go(p) {
    setSeatModal(null);
    setZoneModal(null);
    P(p);
    main.current?.scrollTo(0, 0);
  }
  function open(id) {
    Sel(id);
    go("detail");
  }
  function openScan(code) {
    Code(code);
    go("scan");
  }
  function locate() {
    if (!navigator.geolocation) {
      toast("Location not available");
      return;
    }
    if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
    watch.current = navigator.geolocation.watchPosition(
      (p) => L(p.coords),
      () => {
        L(null);
        toast("Location permission unavailable. Browse all centres instead.");
      },
      { enableHighAccuracy: true, maximumAge: 15000, timeout: 15000 },
    );
  }
  function stopLocation() {
    if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
    watch.current = null;
    L(null);
    arrived.current.clear();
    toast("Location disabled");
  }
  async function enableNotifications() {
    if (!("Notification" in window)) {
      toast(
        "Device notifications unavailable. In-app reminders remain available.",
      );
      return;
    }
    try {
      const p = await Notification.requestPermission();
      toast(
        p === "granted" ? "Notifications enabled" : "Notifications not enabled",
      );
    } catch {
      toast("Notifications unavailable on this device");
    }
  }
  function notify(t, type = "reminder") {
    const item = {
      id: globalThis.crypto?.randomUUID?.() || Date.now() + "-" + Math.random(),
      type,
      message: t,
      time: Date.now(),
      read: false,
    };
    setNotifications((old) => [item, ...old].slice(0, 200));
    toast(t);
    if ("Notification" in window && Notification.permission === "granted")
      try {
        new Notification("Seatable", { body: t });
      } catch {}
  }
  useEffect(() => {
    if (!loc || !reminders) return;
    for (const c of state.centres.filter((c) => c.seatingEnabled !== false)) {
      const d = distance(c, loc),
        k = "arrive-" + c.id,
        leave = "leave-" + c.id;
      if (d < 0.12 && !mine && !arrived.current.has(k)) {
        arrived.current.add(k);
        notify(`At ${c.name}? Scan your seat QR when seated.`, "arrival");
      }
      if (d > 0.25) arrived.current.delete(k);
      if (
        mine?.startsWith(c.id + "-") &&
        d > 0.3 &&
        !arrived.current.has(leave)
      ) {
        arrived.current.add(leave);
        notify("Leaving? Remember to release your seat.", "departure");
      }
      if (d < 0.15) arrived.current.delete(leave);
    }
  }, [loc, state.centres, mine, reminders]); // One reminder per active check-in, including after a page refresh.
  const activeVisit = history.find((h) => h.seat === mine);
  const checkedInAt = activeVisit?.action === "in" ? activeVisit.time : null;
  useEffect(() => {
    if (!mine || !reminders || !checkedInAt || !connected) return;
    const visitKey = mine + ":" + checkedInAt;
    const delay = 60 * 60 * 1000;
    function check() {
      if (read("hour-reminder", null) === visitKey) return;
      if (Date.now() - checkedInAt < delay) return;
      write("hour-reminder", visitKey);
      notify(
        "You have been seated for 1 hour. If you have finished dining, please release your seat in Activity.",
        "hour",
      );
    }
    check();
    const timeout = setTimeout(
      check,
      Math.max(0, checkedInAt + delay - Date.now()),
    );
    const interval = setInterval(check, 15000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, [mine, checkedInAt, reminders, connected]);
  async function changeSeat(seat, action) {
    if (busy) return;
    B(true);
    try {
      const r = await fetch("/api/seat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seat, user, action }),
      });
      const s = await r.json();
      if (!r.ok) throw Error(s.error || "Unable to update seat");
      S(s);
      H((old) =>
        action === "in" &&
        mine === seat &&
        old.find((h) => h.seat === seat)?.action === "in"
          ? old
          : [{ seat, action, time: Date.now() }, ...old].slice(0, 100),
      );
      toast(action === "in" ? "Seat checked in" : "Seat released");
      go("activity");
    } catch (e) {
      toast(e.message);
    } finally {
      B(false);
    }
  }
  const app = {
    state,
    user,
    mine,
    loc,
    saved,
    history,
    fontSize,
    setFontSize,
    contrast,
    setContrast,
    reminders,
    setReminders,
    enableNotifications,
    locate,
    stopLocation,
    go,
    open,
    openScan,
    scanCode,
    changeSeat,
    busy,
    openSeatModal: setSeatModal,
    zoneModal,
    openZoneModal: setZoneModal,
    toggleSaved: (id) =>
      Save((old) =>
        old.includes(id) ? old.filter((x) => x !== id) : [...old, id],
      ),
  };
  const unread = notifications.filter((n) => !n.read).length;
  function openNotifications() {
    if (page === "notifications") {
      go(previousPage.current);
      return;
    }
    previousPage.current = page;
    go("notifications");
  }
  const c = state.centres.find((c) => c.id === selected);
  return (
    <div
      className={"phone " + (contrast ? "contrast" : "")}
      style={{
        "--app-font-size": `${Math.max(8, Math.min(26, Number(fontSize) || 17))}px`,
      }}
    >
      <div className="phoneContent" inert={!!seatModal || !!zoneModal}>
        <div className="deviceStatus" aria-hidden="true">
          <b>9:41</b>
          <i />
          <span>
            <Signal />
            <Wifi />
            <BatteryFull />
          </span>
        </div>
        <header>
          <div className="brand">
            <span className="brandMark">
              <Armchair strokeWidth={1.5} />
            </span>
            seatable<span className="accent">.</span>
          </div>
          <button
            className={
              "iconButton notificationBell " +
              (page === "notifications" ? "active" : "")
            }
            aria-label={`Notifications, ${unread} unread`}
            aria-pressed={page === "notifications"}
            onClick={openNotifications}
          >
            <Bell />
            {unread > 0 && (
              <span className="notificationBadge" aria-hidden="true">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </button>
        </header>
        
        <main ref={main} key={page === "detail" ? selected : "main"}>
          {page === "home" && <Explore key="home" app={app} />}
          {page === "saved" && <Explore key="saved" app={app} savedOnly />}
          {page === "detail" && c && <Centre key={c.id} app={app} c={c} />}
          {page === "scan" && <Scan app={app} />}
          {page === "activity" && <Activity app={app} />}
          {page === "settings" && <Settings app={app} />}
          {page === "notifications" && (
            <Notifications
              items={notifications}
              onBack={() => go(previousPage.current)}
              onRead={(id) =>
                setNotifications((old) =>
                  old.map((n) => (n.id === id ? { ...n, read: true } : n)),
                )
              }
              onReadAll={() =>
                setNotifications((old) =>
                  old.map((n) => ({ ...n, read: true })),
                )
              }
            />
          )}
        </main>
        <Nav page={page} go={go} />
        <div className="homeIndicator" aria-hidden="true" />
      </div>
      {notice && (
        <div className="toast" role="status">
          {notice}
          <button onClick={() => N("")} aria-label="Dismiss notification">
            ×
          </button>
        </div>
      )}
      {zoneModal && c && (
        <ZoneModal
          app={app}
          c={c}
          zone={zoneModal}
          suspended={!!seatModal}
          close={() => setZoneModal(null)}
        />
      )}
      {seatModal && (
        <SeatScanModal
          app={app}
          target={seatModal}
          close={() => setSeatModal(null)}
        />
      )}
    </div>
  );
}
