import { createFileRoute } from "@tanstack/react-router";
import { Construction } from "lucide-react";
import { Empty, PageHeader } from "@/components/kit";

export const Route = createFileRoute("/_shell/pfand")({
  head: () => ({ meta: [{ title: "Pfandverwaltung – iPad Service" }, { name: "description", content: "Pfandverwaltung im iPad Service." }] }),
  component: Page,
});

function Page() {
  return (
    <>
      <PageHeader title="Pfandverwaltung" />
      <Empty icon={Construction} title="Dieser Bereich ist noch nicht fertig" text="Er wird im nächsten Arbeitsschritt umgesetzt." />
    </>
  );
}
