import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "iPad Service" },
      { name: "description", content: "iPad Service – Reparaturen, Verkauf und Pfandverwaltung." },
      { property: "og:title", content: "iPad Service" },
      { property: "og:description", content: "iPad Service – Reparaturen, Verkauf und Pfandverwaltung." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
});
