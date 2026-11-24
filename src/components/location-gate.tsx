import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useLocation } from "@tanstack/react-router";
import { Loader2, MapPin, MapPinOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isAtSchool, distanceMeters, SCHOOL_LOCATION } from "@/lib/location";
import logo from "@/assets/ipad-service-logo.png.asset.json";

type State = { kind: "checking" } | { kind: "ok" } | { kind: "outside"; meters: number } | { kind: "error"; message: string };
const CACHE_KEY = "ipad-service-location-ok";
const CACHE_MS = 30 * 60 * 1000;

/** Only lets the app run at the Friedensschule Osnabrück (browser location). */
export function LocationGate({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const [state, setState] = useState<State>({ kind: "checking" });

  // Public customer entry points must remain reachable from outside the school.
  if (pathname === "/" || pathname === "/reparatur-anfrage") return <>{children}</>;

  const check = useCallback(() => {
    setState({ kind: "checking" });
    if (!("geolocation" in navigator)) {
      setState({ kind: "error", message: "Dieses Gerät unterstützt keine Standortbestimmung." });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        if (isAtSchool(latitude, longitude, accuracy)) {
          sessionStorage.setItem(CACHE_KEY, String(Date.now()));
          setState({ kind: "ok" });
        } else {
          sessionStorage.removeItem(CACHE_KEY);
          setState({ kind: "outside", meters: distanceMeters(SCHOOL_LOCATION, { lat: latitude, lng: longitude }) });
        }
      },
      (err) =>
        setState({
          kind: "error",
          message:
            err.code === err.PERMISSION_DENIED
              ? "Bitte erlaube den Zugriff auf deinen Standort, damit die App geprüft werden kann."
              : "Standort konnte nicht ermittelt werden. Bitte erneut versuchen.",
        }),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  }, []);

  useEffect(() => {
    const cached = Number(sessionStorage.getItem(CACHE_KEY) ?? 0);
    if (cached && Date.now() - cached < CACHE_MS) setState({ kind: "ok" });
    else check();
  }, [check]);

  if (state.kind === "ok") return <>{children}</>;

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-6">
      <div className="card-surface w-full max-w-sm p-8 text-center">
        <img src={logo.url} alt="iPad Service" className="mx-auto h-16 w-16" />
        <h1 className="mt-4 text-xl font-semibold">iPad Service</h1>
        {state.kind === "checking" && (
          <p className="mt-4 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Standort wird geprüft …
          </p>
        )}
        {state.kind === "outside" && (
          <>
            <MapPinOff className="mx-auto mt-6 h-8 w-8 text-destructive" />
            <p className="mt-3 text-sm text-muted-foreground">
              Diese App ist nur an der Friedensschule Osnabrück verfügbar. Du bist etwa{" "}
              {meters(state.meters)} entfernt.
            </p>
          </>
        )}
        {state.kind === "error" && (
          <>
            <MapPin className="mx-auto mt-6 h-8 w-8 text-warning" />
            <p className="mt-3 text-sm text-muted-foreground">{state.message}</p>
          </>
        )}
        {state.kind !== "checking" && (
          <Button className="mt-6 w-full" onClick={check}>
            Erneut prüfen
          </Button>
        )}
      </div>
    </div>
  );
}

const meters = (m: number) => (m >= 1000 ? `${(m / 1000).toLocaleString("de-DE", { maximumFractionDigits: 1 })} km` : `${Math.round(m)} m`);
