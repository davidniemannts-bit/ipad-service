import { createFileRoute } from "@tanstack/react-router";
import { SalesPage } from "@/components/admin-pages";
export const Route = createFileRoute("/_shell/verkaeufe")({
 head: () => ({ meta: [{ title: "Verkäufe – iPad Service" }, { name: "description", content: "Verkäufe erfassen und verwalten." }] }),
 component: SalesPage,
});
