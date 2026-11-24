import { createFileRoute } from "@tanstack/react-router";
import { DepositsPage } from "@/components/admin-pages";
export const Route = createFileRoute("/_shell/pfand")({
 head: () => ({ meta: [{ title: "Pfandverwaltung – iPad Service" }, { name: "description", content: "Pfandvorgänge und Erstattungen verwalten." }] }),
 component: DepositsPage,
});
