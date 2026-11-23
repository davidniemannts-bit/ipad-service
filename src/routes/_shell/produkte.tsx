import { createFileRoute } from "@tanstack/react-router";
import { Construction } from "lucide-react";
import { Empty, PageHeader } from "@/components/kit";

export const Route = createFileRoute("/_shell/produkte")({
  head: () => ({ meta: [{ title: "Produkte – iPad Service" }, { name: "description", content: "Produkte im iPad Service." }] }),
  component: Page,
});

function Page() {
  return (
    <>
      <PageHeader title="Produkte" />
      <Empty icon={Construction} title="Dieser Bereich ist noch nicht fertig" text="Er wird im nächsten Arbeitsschritt umgesetzt." />
    </>
  );
}
