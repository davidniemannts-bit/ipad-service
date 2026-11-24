import { createFileRoute } from "@tanstack/react-router";
import { StatisticsPage } from "@/components/admin-pages";
export const Route = createFileRoute("/_shell/statistiken")({
 head: () => ({ meta: [{ title: "Statistiken – iPad Service" }, { name: "description", content: "Umsatz- und Betriebskennzahlen." }] }),
 component: StatisticsPage,
});
