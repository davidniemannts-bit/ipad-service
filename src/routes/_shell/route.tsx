import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";

// Everything is usable without login (owner's decision); location is checked by LocationGate.
export const Route = createFileRoute("/_shell")({
  ssr: false,
  component: AppShell,
});
