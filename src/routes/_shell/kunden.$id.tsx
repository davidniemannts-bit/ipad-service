import { createFileRoute } from "@tanstack/react-router";
import { Construction } from "lucide-react";
import { Empty, PageHeader } from "@/components/kit";

export const Route = createFileRoute("/_shell/kunden/$id")({
  head: () => ({ meta: [{ title: "Kundendetails – iPad Service" }, { name: "description", content: "Kundendetails im iPad Service." }] }),
  component: Page,
});

function Page() {
  return (
    <>
      <PageHeader title="Kundendetails" />
      <Empty icon={Construction} title="Dieser Bereich ist noch nicht fertig" text="Er wird im nächsten Arbeitsschritt umgesetzt." />
    </>
  );
}
