import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AdminLoginDialog } from "@/components/login-dialogs";
import { ArrowRight, CheckCircle2, Clock3, ShieldCheck, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import logo from "@/assets/ipad-service-logo.png.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "iPad Service – Reparatur einfach anfragen" },
      { name: "description", content: "Reparaturanfrage für iPad, iPhone, Mac und mehr einfach online einreichen." },
      { name: "robots", content: "index,follow" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  return (
    <main className="min-h-screen overflow-hidden bg-[#f5f8ff] text-slate-900">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <button type="button" onClick={() => setAdminLoginOpen(true)} className="flex items-center gap-3 rounded-xl text-left transition hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-4" aria-label="iPad Service Anmeldung öffnen">
          <img src={logo.url} alt="iPad Service Logo" className="h-12 w-12 object-contain" />
          <span className="text-xl font-bold tracking-tight">iPad Service</span>
        </button>
        <Link to="/reparatur-anfrage" className="text-sm font-semibold text-slate-700 transition hover:text-blue-700">
          Reparatur anfragen
        </Link>
      </header>

      <section className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-12 sm:px-8 md:grid-cols-[1.08fr_.92fr] md:pb-28 md:pt-20">
        <div className="absolute -right-40 -top-32 h-[28rem] w-[28rem] rounded-full bg-blue-200/50 blur-3xl" />
        <div className="relative z-10">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white/80 px-4 py-2 text-sm font-medium text-blue-800 shadow-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Persönlicher Geräteservice
          </div>
          <h1 className="max-w-2xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
            Dein Gerät. Unser Service. <span className="text-blue-700">Einfach repariert.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
            Beschreibe dein Problem ganz bequem online. Reiche deine Reparaturanfrage ein und wir prüfen sie, bevor ein Auftrag angelegt wird.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="h-14 rounded-2xl px-7 text-base shadow-lg shadow-blue-700/20">
              <Link to="/reparatur-anfrage">Auftrag aufgeben <ArrowRight className="ml-2 h-5 w-5" /></Link>
            </Button>
            <div className="flex items-center gap-2 px-2 text-sm text-slate-500">
              <ShieldCheck className="h-5 w-5 text-emerald-600" /> Ohne Kundenkonto anfragen
            </div>
          </div>
        </div>

        <div className="relative z-10 mx-auto w-full max-w-md">
          <div className="absolute -inset-5 rounded-[2.5rem] bg-gradient-to-br from-blue-200/70 to-indigo-100/50 blur-xl" />
          <div className="relative rounded-[2rem] border border-white bg-white/90 p-7 shadow-[0_24px_80px_-28px_rgba(38,75,145,0.35)] backdrop-blur">
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700"><Wrench className="h-6 w-6" /></div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">Einfach online</span>
            </div>
            <h2 className="mt-7 text-2xl font-bold tracking-tight">So funktioniert’s</h2>
            <div className="mt-6 space-y-5">
              <div className="flex gap-4"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-700">1</span><div><p className="font-semibold">Anfrage ausfüllen</p><p className="mt-1 text-sm leading-6 text-slate-500">Gerät, Modell und Fehler kurz beschreiben.</p></div></div>
              <div className="flex gap-4"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-700">2</span><div><p className="font-semibold">Unterschreiben und senden</p><p className="mt-1 text-sm leading-6 text-slate-500">Direkt auf dem Bildschirm unterschreiben – auch mit Apple Pencil.</p></div></div>
              <div className="flex gap-4"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-700">3</span><div><p className="font-semibold">Rückmeldung erhalten</p><p className="mt-1 text-sm leading-6 text-slate-500">Deine Anfrage wird geprüft und anschließend genehmigt oder abgelehnt.</p></div></div>
            </div>
            <div className="mt-7 flex items-center gap-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
              <Clock3 className="h-5 w-5 shrink-0 text-blue-700" /> Erst nach der Prüfung entsteht ein Reparaturauftrag.
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-blue-100 bg-white/75">
        <div className="mx-auto flex max-w-6xl flex-col gap-5 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div><p className="text-lg font-bold">Bereit? Starte jetzt deine Reparaturanfrage.</p><p className="mt-1 text-sm text-slate-500">Schnell, unkompliziert und ohne vorherige Anmeldung.</p></div>
          <Button asChild variant="outline" size="lg" className="rounded-xl border-blue-200 bg-white"><Link to="/reparatur-anfrage">Auftrag aufgeben <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
        </div>
      </section>
      <footer className="mx-auto max-w-6xl px-5 py-7 text-xs text-slate-400 sm:px-8">© {new Date().getFullYear()} iPad Service</footer>
      <AdminLoginDialog open={adminLoginOpen} onOpenChange={setAdminLoginOpen} />
    </main>
  );
}
