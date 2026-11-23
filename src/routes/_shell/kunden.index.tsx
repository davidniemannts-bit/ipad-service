import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus, Search, Users, Pencil, Trash2, Phone, Mail, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Confirm, Empty, ErrorBox, Loading, PageHeader, Panel } from "@/components/kit";
import { CustomerDialog, useInvalidateAll } from "@/components/forms";
import { useCustomers } from "@/lib/data";
import { errMsg, type Tables } from "@/lib/app";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_shell/kunden/")({
  head: () => ({ meta: [{ title: "Kunden – iPad Service" }, { name: "description", content: "Kundenverwaltung des iPad Service." }] }),
  component: CustomersPage,
});

function CustomersPage() {
  const { data, isLoading, error } = useCustomers();
  const invalidate = useInvalidateAll();
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Tables<"customers"> | null>(null);
  const [open, setOpen] = useState(false);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (data ?? []).filter((c) => !s || [c.first_name, c.last_name, c.phone, c.email, c.address].some((v) => v?.toLowerCase().includes(s)));
  }, [data, q]);

  async function remove(id: string) {
    const { error } = await supabase.from("customers").delete().eq("id", id);
    if (error) { toast.error(errMsg(error)); return; }
    toast.success("Kunde gelöscht");
    void invalidate();
  }

  return (
    <>
      <PageHeader
        title="Kunden"
        description={`${data?.length ?? 0} Kunden`}
        action={<Button onClick={() => { setEditing(null); setOpen(true); }}><Plus /> Neuer Kunde</Button>}
      />
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="h-11 rounded-xl bg-surface pl-9" placeholder="Kunden suchen …" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {isLoading ? <Loading /> : error ? <ErrorBox error={error} /> : list.length === 0 ? (
        <Empty icon={Users} title={q ? "Keine Treffer" : "Noch keine Kunden"} text={q ? "Passe deine Suche an." : "Lege deinen ersten Kunden an."} />
      ) : (
        <Panel className="divide-y overflow-hidden">
          {list.map((c) => (
            <div key={c.id} className="flex items-center gap-3 px-4 py-3">
              <Link to="/kunden/$id" params={{ id: c.id }} className="flex min-w-0 flex-1 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary">
                  {c.first_name.charAt(0)}{c.last_name.charAt(0)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-medium">{c.first_name} {c.last_name}</span>
                  <span className="flex flex-wrap gap-x-4 text-xs text-muted-foreground">
                    {c.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{c.phone}</span>}
                    {c.email && <span className="flex items-center gap-1 truncate"><Mail className="h-3 w-3" />{c.email}</span>}
                  </span>
                </span>
              </Link>
              <Button size="icon" variant="ghost" aria-label="Bearbeiten" onClick={() => { setEditing(c); setOpen(true); }}><Pencil /></Button>
              <Confirm
                trigger={<Button size="icon" variant="ghost" aria-label="Löschen"><Trash2 className="text-destructive" /></Button>}
                title="Kunde löschen?"
                description={`${c.first_name} ${c.last_name} wird dauerhaft gelöscht. Kunden mit Aufträgen oder Pfandvorgängen können nicht gelöscht werden.`}
                confirmLabel="Löschen"
                destructive
                onConfirm={() => void remove(c.id)}
              />
              <ChevronRight className="hidden h-4 w-4 text-muted-foreground sm:block" />
            </div>
          ))}
        </Panel>
      )}
      <CustomerDialog open={open} onOpenChange={setOpen} customer={editing} />
    </>
  );
}
