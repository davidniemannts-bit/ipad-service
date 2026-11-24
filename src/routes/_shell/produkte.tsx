import { createFileRoute } from "@tanstack/react-router";
import { ProductsPage } from "@/components/admin-pages";
export const Route = createFileRoute("/_shell/produkte")({
 head: () => ({ meta: [{ title: "Produkte – iPad Service" }, { name: "description", content: "Produkte und Lagerbestand verwalten." }] }),
 component: ProductsPage,
});
