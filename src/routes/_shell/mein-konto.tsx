import { createFileRoute } from "@tanstack/react-router";
import { AccountPage } from "@/components/admin-pages";
export const Route = createFileRoute("/_shell/mein-konto")({
 head: () => ({ meta: [{ title: "Mein Konto – iPad Service" }, { name: "description", content: "Kontoinformationen." }] }),
 component: AccountPage,
});
