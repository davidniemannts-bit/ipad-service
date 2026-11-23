import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { errMsg, type Tables } from "@/lib/app";
import { Field, zodErrors } from "./kit";

export function useInvalidateAll() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries();
}

/** Parses German decimal input ("12,50") to a number. */
export const num = (v: string) => Number(v.replace(",", ".").trim());
export const moneySchema = (label: string) =>
  z.string().trim().refine((v) => v !== "" && !Number.isNaN(num(v)) && num(v) >= 0 && num(v) < 1_000_000, `${label}: bitte gültigen Betrag eingeben`);

export function FormDialog({ open, onOpenChange, title, children, onSubmit, busy, submitLabel = "Speichern", wide }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; children: React.ReactNode;
  onSubmit: () => void; busy: boolean; submitLabel?: string; wide?: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`max-h-[90vh] overflow-y-auto rounded-2xl ${wide ? "sm:max-w-2xl" : "sm:max-w-lg"}`}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
          className="space-y-4"
        >
          {children}
          <DialogFooter className="gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Abbrechen</Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />} {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const customerSchema = z.object({
  first_name: z.string().trim().min(1, "Vorname ist erforderlich").max(100),
  last_name: z.string().trim().min(1, "Nachname ist erforderlich").max(100),
  phone: z.string().trim().max(40).regex(/^[0-9+()/\s-]*$/, "Ungültige Telefonnummer"),
  email: z.union([z.literal(""), z.string().trim().email("Ungültige E-Mail-Adresse").max(255)]),
  address: z.string().trim().max(300),
});
type CustomerForm = z.infer<typeof customerSchema>;
const emptyCustomer: CustomerForm = { first_name: "", last_name: "", phone: "", email: "", address: "" };

export function CustomerDialog({ open, onOpenChange, customer }: { open: boolean; onOpenChange: (o: boolean) => void; customer: Tables<"customers"> | null }) {
  const invalidate = useInvalidateAll();
  const [form, setForm] = useState<CustomerForm>(emptyCustomer);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(customer ? { first_name: customer.first_name, last_name: customer.last_name, phone: customer.phone ?? "", email: customer.email ?? "", address: customer.address ?? "" } : emptyCustomer);
  }, [open, customer]);

  const set = (k: keyof CustomerForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function save() {
    const parsed = customerSchema.safeParse(form);
    if (!parsed.success) return setErrors(zodErrors(parsed.error));
    setBusy(true);
    const row = { ...parsed.data, phone: parsed.data.phone || null, email: parsed.data.email || null, address: parsed.data.address || null };
    const { error } = customer
      ? await supabase.from("customers").update(row).eq("id", customer.id)
      : await supabase.from("customers").insert(row);
    setBusy(false);
    if (error) { toast.error(errMsg(error)); return; }
    toast.success(customer ? "Kunde aktualisiert" : "Kunde angelegt");
    void invalidate();
    onOpenChange(false);
  }

  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={customer ? "Kunde bearbeiten" : "Neuer Kunde"} onSubmit={save} busy={busy}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Vorname *" error={errors["first_name"]}><Input value={form.first_name} onChange={set("first_name")} /></Field>
        <Field label="Nachname *" error={errors["last_name"]}><Input value={form.last_name} onChange={set("last_name")} /></Field>
        <Field label="Telefonnummer" error={errors["phone"]}><Input type="tel" value={form.phone} onChange={set("phone")} /></Field>
        <Field label="E-Mail-Adresse" error={errors["email"]}><Input type="email" value={form.email} onChange={set("email")} /></Field>
      </div>
      <Field label="Adresse" error={errors["address"]}><Textarea rows={2} value={form.address} onChange={set("address")} /></Field>
    </FormDialog>
  );
}
