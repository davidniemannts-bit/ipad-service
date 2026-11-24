import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search, Wrench, Pencil, Trash2, CalendarClock } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Confirm, Empty, ErrorBox, Field, Loading, PageHeader, Panel, Pill, nativeSelect, zodErrors } from "@/components/kit";
import { FormDialog, moneySchema, num, useInvalidateAll } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import { useCustomers } from "@/lib/data";
import { customerName, devices, errMsg, eur, fmtDate, repairStatus, repairStatuses, type RepairStatus, type Tables } from "@/lib/app";

export const Route = createFileRoute("/_shell/auftraege")({
  head: () => ({ meta: [{ title: "Aufträge – iPad Service" }, { name: "description", content: "Reparaturaufträge verwalten." }] }),
  component: OrdersPage,
});

type Order = Tables<"repair_orders"> & { customers: { first_name: string; last_name: string } | null };

export function useOrders() {
  return useQuery({
    queryKey: ["repair_orders"],
    queryFn: async () => {
      const { data, error } = await supabase.from("repair_orders").select("*, customers(first_name, last_name)").order("created_at", { ascending: false });
      if (error) throw error;
      return data as Order[];
    },
  });
}

function OrdersPage() {
  const { data, isLoading, error } = useOrders();
  const invalidate = useInvalidateAll();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"" | RepairStatus | "offen">("");
  const [editing, setEditing] = useState<Order | null>(null);
  const [open, setOpen] = useState(false);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (data ?? []).filter((o) => {
      if (status === "offen" && !["neu", "in_bearbeitung", "wartet_teile"].includes(o.status)) return false;
      if (status && status !== "offen" && o.status !== status) return false;
      if (!s) return true;
      return [String(o.order_no), o.device, o.model, o.issue, o.notes, customerName(o.customers)].some((v) => v?.toLowerCase().includes(s));
    });
  }, [data, q, status]);

  async function changeStatus(id: string, value: RepairStatus) {
    const { error } = await supabase.from("repair_orders").update({ status: value }).eq("id", id);
    if (error) { toast.error(errMsg(error)); return; }
    toast.success(`Status: ${repairStatus(value).label}`);
    void invalidate();
  }

  async function remove(id: string) {
    const { error } = await supabase.from("repair_orders").delete().eq("id", id);
    if (error) { toast.error(errMsg(error)); return; }
    toast.success("Auftrag gelöscht");
    void invalidate();
  }

  return (
    <>
      <PageHeader title="Aufträge" description="Reparaturaufträge erstellen, bearbeiten und durchsuchen" action={<Button onClick={() => { setEditing(null); setOpen(true); }}><Plus /> Neuer Auftrag</Button>} />
      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_220px]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="h-11 rounded-xl bg-surface pl-9" placeholder="Nr., Kunde, Gerät, Fehler …" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className={`${nativeSelect} h-11 rounded-xl bg-surface`} value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
          <option value="">Alle Status</option>
          <option value="offen">Alle offenen</option>
          {repairStatuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>
      {isLoading ? <Loading /> : error ? <ErrorBox error={error} /> : list.length === 0 ? (
        <Empty icon={Wrench} title={data?.length ? "Keine Treffer" : "Noch keine Aufträge"} text={data?.length ? "Passe Suche oder Filter an." : "Lege den ersten Reparaturauftrag an."} />
      ) : (
        <div className="grid gap-3">
          {list.map((o) => {
            const st = repairStatus(o.status);
            return (
              <Panel key={o.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-muted-foreground">#{o.order_no}</span>
                      <Pill tone={st.tone}>{st.label}</Pill>
                    </div>
                    <p className="mt-1 font-semibold">{o.device}{o.model ? ` · ${o.model}` : ""}</p>
                    <Link to="/kunden/$id" params={{ id: o.customer_id }} className="text-sm text-primary hover:underline">{customerName(o.customers)}</Link>
                    <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{o.issue}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold tabular-nums">{eur(o.price)}</p>
                    <p className="text-xs text-muted-foreground">Erstellt {fmtDate(o.created_at)}</p>
                    {o.due_date && <p className="flex items-center justify-end gap-1 text-xs text-muted-foreground"><CalendarClock className="h-3 w-3" /> {fmtDate(o.due_date)}</p>}
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3">
                  <select aria-label="Status ändern" className={`${nativeSelect} h-9 w-auto flex-1 sm:flex-none`} value={o.status} onChange={(e) => void changeStatus(o.id, e.target.value as RepairStatus)}>
                    {repairStatuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                  <Button size="sm" variant="outline" onClick={() => { setEditing(o); setOpen(true); }}><Pencil /> Bearbeiten</Button>
                  {(["fertig", "abgeholt", "storniert"] as RepairStatus[]).includes(o.status) && (
                    <Confirm
                      trigger={<Button size="sm" variant="ghost" aria-label="Erledigten oder stornierten Auftrag löschen"><Trash2 className="text-destructive" /></Button>}
                      title="Auftrag endgültig löschen?"
                      description={`Der ${o.status === "storniert" ? "stornierte" : "erledigte"} Auftrag #${o.order_no} wird dauerhaft gelöscht. Diese Aktion kann nicht rückgängig gemacht werden.`}
                      confirmLabel="Endgültig löschen"
                      destructive
                      onConfirm={() => void remove(o.id)}
                    />
                  )}
                </div>
              </Panel>
            );
          })}
        </div>
      )}
      <OrderDialog open={open} onOpenChange={setOpen} order={editing} />
    </>
  );
}

const schema = z.object({
  customer_id: z.string().uuid("Bitte Kunden auswählen"),
  device: z.string().min(1, "Bitte Gerät auswählen"),
  model: z.string().trim().max(100),
  issue: z.string().trim().min(1, "Fehlerbeschreibung ist erforderlich").max(2000),
  price: moneySchema("Reparaturpreis"),
  status: z.enum(["neu", "in_bearbeitung", "wartet_teile", "fertig", "abgeholt", "storniert"]),
  created: z.string().min(1, "Erstellungsdatum fehlt"),
  due_date: z.string(),
  notes: z.string().trim().max(2000),
  signature_data: z.string().max(1500000),
});
type Form = z.infer<typeof schema>;
const today = () => new Date().toISOString().slice(0, 10);

function SignaturePad({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [hasSignature, setHasSignature] = useState(Boolean(value));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (value) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      img.src = value;
      setHasSignature(true);
    } else {
      setHasSignature(false);
    }
  }, [value]);

  function point(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function start(e: React.PointerEvent<HTMLCanvasElement>) {
    e.preventDefault();
    const canvas = canvasRef.current!;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const p = point(e);
    drawing.current = true;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + 0.1, p.y + 0.1);
    ctx.stroke();
    setHasSignature(true);
  }

  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    e.preventDefault();
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const p = point(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }

  function finish() {
    if (!drawing.current) return;
    drawing.current = false;
    const canvas = canvasRef.current;
    if (canvas) onChange(canvas.toDataURL("image/png"));
  }

  function clear() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
    onChange("");
  }

  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-xl border border-dashed border-border bg-white">
        <canvas
          ref={canvasRef}
          width={900}
          height={220}
          aria-label="Feld für handschriftliche Unterschrift"
          className="block h-36 w-full touch-none cursor-crosshair"
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={finish}
          onPointerCancel={finish}
          onLostPointerCapture={finish}
        />
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">{hasSignature ? "Unterschrift erfasst" : "Hier unterschreiben"}</span>
        <Button type="button" size="sm" variant="outline" onClick={clear}>Unterschrift löschen</Button>
      </div>
    </div>
  );
}

function OrderDialog({ open, onOpenChange, order }: { open: boolean; onOpenChange: (o: boolean) => void; order: Order | null }) {
  const { data: customers } = useCustomers();
  const invalidate = useInvalidateAll();
  const [form, setForm] = useState<Form>({ customer_id: "", device: "iPad", model: "", issue: "", price: "", status: "neu", created: today(), due_date: "", notes: "", signature_data: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(order
      ? { customer_id: order.customer_id, device: order.device, model: order.model ?? "", issue: order.issue, price: String(order.price).replace(".", ","), status: order.status, created: order.created_at.slice(0, 10), due_date: order.due_date ?? "", notes: order.notes ?? "", signature_data: (order as Order & { signature_data?: string | null }).signature_data ?? "" }
      : { customer_id: "", device: "iPad", model: "", issue: "", price: "", status: "neu", created: today(), due_date: "", notes: "", signature_data: "" });
  }, [open, order]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function save() {
    if (!order && !form.signature_data) { setErrors((e) => ({ ...e, signature_data: "Bitte lasse den Auftrag handschriftlich unterschreiben." })); return; }
    const p = schema.safeParse(form);
    if (!p.success) return setErrors(zodErrors(p.error));
    const d = p.data;
    setBusy(true);
    const row = {
      customer_id: d.customer_id, device: d.device, model: d.model || null, issue: d.issue, price: num(d.price), status: d.status,
      created_at: new Date(`${d.created}T${order ? order.created_at.slice(11, 19) || "12:00:00" : new Date().toTimeString().slice(0, 8)}`).toISOString(),
      due_date: d.due_date || null, notes: d.notes || null,
      signature_data: d.signature_data || null,
    };
    const { error } = order ? await supabase.from("repair_orders").update(row as any).eq("id", order.id) : await supabase.from("repair_orders").insert(row as any);
    setBusy(false);
    if (error) { toast.error(errMsg(error)); return; }
    toast.success(order ? "Auftrag aktualisiert" : "Auftrag erstellt");
    void invalidate();
    onOpenChange(false);
  }

  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={order ? `Auftrag #${order.order_no} bearbeiten` : "Neuer Reparaturauftrag"} onSubmit={save} busy={busy} wide>
      <Field label="Kunde *" error={errors["customer_id"]}>
        <select className={nativeSelect} value={form.customer_id} onChange={set("customer_id")}>
          <option value="">Kunde auswählen …</option>
          {customers?.map((c) => <option key={c.id} value={c.id}>{c.last_name}, {c.first_name}</option>)}
        </select>
        {customers?.length === 0 && <p className="text-xs text-muted-foreground">Lege zuerst unter „Kunden“ einen Kunden an.</p>}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Gerät *" error={errors["device"]}>
          <select className={nativeSelect} value={form.device} onChange={set("device")}>
            {devices.map((d) => <option key={d}>{d}</option>)}
          </select>
        </Field>
        <Field label="Gerätemodell" error={errors["model"]}><Input placeholder="z. B. iPad Air 5. Gen." value={form.model} onChange={set("model")} /></Field>
      </div>
      <Field label="Fehlerbeschreibung *" error={errors["issue"]}><Textarea rows={3} value={form.issue} onChange={set("issue")} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Reparaturpreis (€) *" error={errors["price"]}><Input inputMode="decimal" placeholder="0,00" value={form.price} onChange={set("price")} /></Field>
        <Field label="Status" error={errors["status"]}>
          <select className={nativeSelect} value={form.status} onChange={set("status")}>
            {repairStatuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </Field>
        <Field label="Erstellungsdatum *" error={errors["created"]}><Input type="date" value={form.created} onChange={set("created")} /></Field>
        <Field label="Geplante Fertigstellung" error={errors["due_date"]}><Input type="date" value={form.due_date} onChange={set("due_date")} /></Field>
      </div>
      <Field label="Interne Notizen" error={errors["notes"]}><Textarea rows={2} value={form.notes} onChange={set("notes")} /></Field>
      <Field label="Handschriftliche Unterschrift" error={errors["signature_data"]}>
        <SignaturePad value={form.signature_data} onChange={(value) => setForm((f) => ({ ...f, signature_data: value }))} />
        <p className="text-xs text-muted-foreground">Mit Apple Pencil oder Finger im Unterschriftsfeld unterschreiben. Bei neuen Aufträgen ist die Unterschrift erforderlich.</p>
      </Field>
    </FormDialog>
  );
}
