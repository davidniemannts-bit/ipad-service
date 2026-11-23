import { createFileRoute } from "@tanstack/react-router";
import { Construction } from "lucide-react";
import { Empty, PageHeader } from "@/components/kit";

export const Route = createFileRoute("/_shell/einstellungen")({
  head: () => ({ meta: [{ title: "Einstellungen – iPad Service" }, { name: "description", content: "Einstellungen im iPad Service." }] }),
  component: Page,
});

function Page() {
  return (
    <>
      <PageHeader title="Einstellungen" />
      <Empty icon={Construction} title="Dieser Bereich ist noch nicht fertig" text="Er wird im nächsten Arbeitsschritt umgesetzt." />
    </>
  );
}
