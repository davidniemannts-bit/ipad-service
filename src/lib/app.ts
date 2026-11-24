import type { Database } from "@/integrations/supabase/types";

export const ALLOWED_EMAIL = "niemann.david@outlook.de";

type E = Database["public"]["Enums"];
export type ProductType = E["product_type"];
export type RepairStatus = E["repair_status"];
export type DepositStatus = E["deposit_status"];
export type PaymentMethod = E["payment_method"];
export type Tables<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];

export type Tone = "default" | "primary" | "success" | "warning" | "danger";

export const productTypes: { value: ProductType; label: string }[] = [
  { value: "verkauf", label: "Normaler Verkauf" },
  { value: "pfand", label: "Pfandartikel" },
  { value: "leih", label: "Leihartikel" },
];
export const productTypeLabel = (v: ProductType) => productTypes.find((p) => p.value === v)?.label ?? v;

export const repairStatuses: { value: RepairStatus; label: string; tone: Tone }[] = [
  { value: "neu", label: "Neu", tone: "primary" },
  { value: "in_bearbeitung", label: "In Bearbeitung", tone: "warning" },
  { value: "wartet_teile", label: "Wartet auf Ersatzteile", tone: "danger" },
  { value: "fertig", label: "Fertig", tone: "success" },
  { value: "abgeholt", label: "Abgeholt", tone: "default" },
  { value: "storniert", label: "Storniert", tone: "danger" },
];
export const repairStatus = (v: RepairStatus) => repairStatuses.find((s) => s.value === v)!;

export const depositStatuses: { value: DepositStatus; label: string; tone: Tone }[] = [
  { value: "aktiv", label: "Aktiv", tone: "primary" },
  { value: "zurueckgegeben", label: "Zurückgegeben", tone: "warning" },
  { value: "abgeschlossen", label: "Abgeschlossen", tone: "success" },
];
export const depositStatus = (v: DepositStatus) => depositStatuses.find((s) => s.value === v)!;

export const paymentMethods: { value: PaymentMethod; label: string }[] = [
  { value: "bar", label: "Bar" },
  { value: "karte", label: "Karte" },
  { value: "ueberweisung", label: "Überweisung" },
  { value: "sonstige", label: "Sonstige" },
];
export const paymentLabel = (v: PaymentMethod) => paymentMethods.find((p) => p.value === v)?.label ?? v;

export const devices = ["iPad", "iPad Pro", "iPad Air", "iPad mini", "Apple Pencil", "Sonstiges"];

const eurFmt = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
export const eur = (n: number | string | null | undefined) => eurFmt.format(Number(n ?? 0));

export const fmtDate = (d: string | null | undefined) =>
  d ? new Date(d.length === 10 ? d + "T12:00:00" : d).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }) : "–";
export const fmtDateTime = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "–";

export const customerName = (c: { first_name: string; last_name: string } | null | undefined) =>
  c ? `${c.first_name} ${c.last_name}` : "Ohne Kunde";

/** Turns database errors into clear German messages. */
export function errMsg(error: unknown): string {
  const e = error as { code?: string; message?: string } | null;
  if (!e) return "Unbekannter Fehler";
  if (e.code === "23503") return "Dieser Eintrag ist mit anderen Vorgängen verknüpft und kann nicht gelöscht werden.";
  if (e.code === "23505") return "Dieser Vorgang wurde bereits gebucht.";
  if (e.code === "23514") return "Bitte Eingaben prüfen – ein Wert ist ungültig.";
  if (e.code === "42501") return "Keine Berechtigung.";
  return e.message || "Unbekannter Fehler";
}

/** Converts a local "YYYY-MM-DDTHH:mm" input value to ISO. */
export const localInputToIso = (v: string) => new Date(v).toISOString();
export const nowLocalInput = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

export const isAllowedEmail = (email: string) => email.trim().toLowerCase() === ALLOWED_EMAIL;
