"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import { Crosshair, Gauge, MapPin, Mountain, Navigation, Plane, UserRound } from "lucide-react";
import { StatusBadge } from "@/components/portal/StatusBadge";

// Operations a customer can follow: a drone is assigned and the job isn't finished.
const ACTIVE_STATUSES = ["assigned", "in_progress"];
// A position older than this is shown as "last known" rather than "live".
const LIVE_WINDOW_MS = 2 * 60 * 1000;
export const LIVE_REFRESH_MS = 10 * 1000;

export const trackableRequests = (requests) =>
  (requests ?? []).filter((r) => r.operation?.drone && ACTIVE_STATUSES.includes(r.status));

function timeAgo(iso, now) {
  const seconds = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (seconds < 10) return "just now";
  if (seconds < 60) return `${seconds} s ago`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} h ago`;
  return new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

// Re-renders every few seconds so "updated 20 s ago" keeps counting between data refreshes.
function useNow(intervalMs = 5000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

const droneIconHtml = (heading) => `
  <div style="position:relative;width:40px;height:40px">
    <span class="animate-ping" style="position:absolute;inset:6px;border-radius:9999px;background:rgba(30,90,168,.35)"></span>
    <span style="position:absolute;inset:4px;border-radius:9999px;background:#1e5aa8;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center">
      <svg width="16" height="16" viewBox="0 0 24 24" style="transform:rotate(${heading ?? 0}deg)" fill="#fff">
        <path d="M12 2 4.5 20.3l.7.7L12 18l6.8 3 .7-.7z"/>
      </svg>
    </span>
  </div>`;

// Interactive map: the drone (pointing along its heading), the path flown and the start point.
// Follows the drone until the customer drags the map; "Re-centre" turns following back on.
function LiveMap({ telemetry }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layersRef = useRef(null);
  const followRef = useRef(true);
  const [following, setFollowing] = useState(true);

  useEffect(() => {
    if (!telemetry.length || !containerRef.current) return;
    let cancelled = false;

    import("leaflet").then(({ default: L }) => {
      if (cancelled) return;
      const points = telemetry.map((t) => [t.latitude, t.longitude]);
      const latest = telemetry[telemetry.length - 1];
      const here = [latest.latitude, latest.longitude];

      if (!mapRef.current) {
        const map = L.map(containerRef.current, { zoomControl: true });
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap contributors",
          maxZoom: 19,
        }).addTo(map);
        map.on("dragstart", () => {
          followRef.current = false;
          setFollowing(false);
        });
        layersRef.current = {
          path: L.polyline(points, { color: "#1e5aa8", weight: 4, opacity: 0.8 }).addTo(map),
          start: L.circleMarker(points[0], { radius: 6, color: "#fff", weight: 2, fillColor: "#16a34a", fillOpacity: 1 })
            .bindTooltip("Start")
            .addTo(map),
          drone: L.marker(here, {
            icon: L.divIcon({ className: "", html: droneIconHtml(latest.heading), iconSize: [40, 40], iconAnchor: [20, 20] }),
            zIndexOffset: 1000,
          }).addTo(map),
        };
        mapRef.current = map;
        if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 17 });
        else map.setView(here, 16);
        return;
      }

      const { path, start, drone } = layersRef.current;
      path.setLatLngs(points);
      start.setLatLng(points[0]);
      drone.setLatLng(here);
      drone.setIcon(L.divIcon({ className: "", html: droneIconHtml(latest.heading), iconSize: [40, 40], iconAnchor: [20, 20] }));
      if (followRef.current) mapRef.current.panTo(here);
    });

    return () => {
      cancelled = true;
    };
  }, [telemetry]);

  useEffect(
    () => () => {
      mapRef.current?.remove();
      mapRef.current = null;
    },
    [],
  );

  function recentre() {
    const latest = telemetry[telemetry.length - 1];
    followRef.current = true;
    setFollowing(true);
    mapRef.current?.setView([latest.latitude, latest.longitude], Math.max(mapRef.current.getZoom(), 16));
  }

  return (
    // `isolate` keeps Leaflet's high z-indexes from covering the site header.
    <div className="relative isolate">
      <div ref={containerRef} className="h-80 w-full overflow-hidden rounded-xl border border-border sm:h-[26rem]" />
      {!following && (
        <button
          type="button"
          onClick={recentre}
          className="absolute right-3 bottom-8 z-[1000] inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-sm font-medium text-brand-navy-dark shadow-md hover:bg-slate-50"
        >
          <Crosshair className="size-4" /> Re-centre on drone
        </button>
      )}
    </div>
  );
}

function Stat({ icon: Icon, label, value }) {
  return (
    <div className="rounded-xl border border-border bg-white px-4 py-3">
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="size-3.5" /> {label}
      </p>
      <p className="mt-1 font-semibold text-brand-navy-dark tabular-nums">{value}</p>
    </div>
  );
}

function EmptyState({ title, children }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-white px-6 py-14 text-center">
      <Plane className="mx-auto size-8 text-brand-blue/60" />
      <p className="mt-3 font-semibold text-brand-navy-dark">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{children}</p>
    </div>
  );
}

export function LiveTracking({ requests, isLoading }) {
  const now = useNow();
  const active = trackableRequests(requests);
  const [selectedId, setSelectedId] = useState(null);
  const request = active.find((r) => r.id === selectedId) ?? active[0];

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!request) {
    return (
      <EmptyState title="No drone is flying for you right now">
        When a pilot starts one of your service requests, you can follow the drone here as it works.
      </EmptyState>
    );
  }

  const op = request.operation;
  const telemetry = op.telemetry ?? [];
  const latest = telemetry[telemetry.length - 1];
  const isLive = latest && now - new Date(latest.recordedAt).getTime() < LIVE_WINDOW_MS;

  return (
    <div className="space-y-4">
      {active.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a flight to follow">
          {active.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelectedId(r.id)}
              aria-pressed={r.id === request.id}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${
                r.id === request.id
                  ? "border-brand-blue bg-brand-blue text-white"
                  : "border-border bg-white text-brand-navy-dark hover:bg-slate-50"
              }`}
            >
              {r.service} · {r.operation.drone.name}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold text-brand-navy-dark">{request.service}</p>
          <p className="text-sm text-muted-foreground">{request.location || request.region || "Your field"}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={request.status} />
          {latest &&
            (isLive ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-700">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-green-500 opacity-75" />
                  <span className="relative inline-flex size-2 rounded-full bg-green-600" />
                </span>
                Live
              </span>
            ) : (
              <span className="rounded-full border border-border bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                Last known position
              </span>
            ))}
        </div>
      </div>

      {latest ? (
        <>
          <LiveMap key={op.id} telemetry={telemetry} />
          <p className="text-xs text-muted-foreground">
            Updated {timeAgo(latest.recordedAt, now)} · refreshes every {LIVE_REFRESH_MS / 1000} seconds. Drag the map to look
            around.
          </p>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <Stat icon={Plane} label="Drone" value={op.drone.name} />
            <Stat icon={UserRound} label="Pilot" value={op.pilot?.name ?? "Not yet assigned"} />
            <Stat icon={Mountain} label="Altitude" value={latest.altitude != null ? `${Math.round(latest.altitude)} m` : "—"} />
            <Stat
              icon={Gauge}
              label="Speed"
              value={latest.speed != null ? `${(latest.speed * 3.6).toFixed(0)} km/h` : "—"}
            />
            <Stat icon={Navigation} label="Heading" value={latest.heading != null ? `${Math.round(latest.heading)}°` : "—"} />
            <Stat
              icon={MapPin}
              label="Position"
              value={`${latest.latitude.toFixed(5)}, ${latest.longitude.toFixed(5)}`}
            />
          </div>
        </>
      ) : (
        <EmptyState title={`${op.drone.name} is assigned to this job`}>
          Its position will appear on the map as soon as the flight starts.
        </EmptyState>
      )}
    </div>
  );
}
