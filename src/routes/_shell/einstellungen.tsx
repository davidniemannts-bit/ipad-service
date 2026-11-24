import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/components/admin-pages";
export const Route = createFileRoute("/_shell/einstellungen")({
 head: () => ({ meta: [{ title: "Einstellungen – iPad Service" }, { name: "description", content: "Betriebseinstellungen." }] }),
 component: SettingsPage,
});
