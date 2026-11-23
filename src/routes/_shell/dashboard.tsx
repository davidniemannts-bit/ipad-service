import { createFileRoute, Link } from "@tanstack/react-router";
import { Users, Wrench, CheckCircle2, ShoppingBag, Euro, CalendarDays, TrendingUp, Repeat, Undo2 } from "lucide-react";
import { ErrorBox, Loading, PageHeader, StatCard } from "@/components/kit";
import { useStats } from "@/lib/data";
import { eur } from "@/lib/app";

export const Route = createFileRoute("/_shell/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard – iPad Service" }, { name: "description", content: "Kennzahlen des iPad Service auf einen Blick." }] }),
  component: Dashboard,
});

function Dashboard() {
  const { data, isLoading, error } = useStats();
  const today = new Date().toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return (
    <>
      <PageHeader title="Dashboard" description={today} />
      {isLoading ? <Loading /> : error ? <ErrorBox error={error} /> : data && (
        <div className="space-y-8">
          <Section title="Umsatz" note="Verkäufe und abgeholte Reparaturen – ohne Pfand">
            <StatCard label="Tagesumsatz" value={eur(data.kpis.revenue_today)} icon={Euro} />
            <StatCard label="Monatsumsatz" value={eur(data.kpis.revenue_month)} icon={CalendarDays} />
            <StatCard label="Gesamtumsatz" value={eur(data.kpis.revenue_total)} icon={TrendingUp} />
          </Section>
          <Section title="Betrieb">
            <Link to="/kunden"><StatCard label="Kunden" value={data.kpis.customers} icon={Users} tone="default" /></Link>
            <Link to="/auftraege"><StatCard label="Offene Aufträge" value={data.kpis.open_orders} icon={Wrench} tone="warning" /></Link>
            <Link to="/auftraege"><StatCard label="Abgeschlossene Aufträge" value={data.kpis.done_orders} icon={CheckCircle2} tone="success" /></Link>
            <Link to="/verkaeufe"><StatCard label="Verkäufe" value={data.kpis.sales_count} icon={ShoppingBag} tone="default" /></Link>
          </Section>
          <Section title="Pfand" note="Wird getrennt vom Umsatz geführt">
            <Link to="/pfand"><StatCard label="Aktuell hinterlegtes Pfand" value={eur(data.kpis.deposit_held)} icon={Repeat} tone="primary" /></Link>
            <Link to="/pfand"><StatCard label="Offene Pfandrückgaben" value={data.kpis.deposit_open_returns} icon={Undo2} tone="warning" /></Link>
          </Section>
        </div>
      )}
    </>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-baseline gap-x-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        {note && <span className="text-xs text-muted-foreground">{note}</span>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{children}</div>
    </section>
  );
}
