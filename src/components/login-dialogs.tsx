import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Loader2, Lock, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { isAllowedEmail } from "@/lib/app";

type Props = { open: boolean; onOpenChange: (o: boolean) => void };

function Header({ icon: Icon, title, text }: { icon: typeof Mail; title: string; text: string }) {
  return (
    <DialogHeader>
      <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary">
        <Icon className="h-5 w-5" />
      </div>
      <DialogTitle className="text-center">{title}</DialogTitle>
      <DialogDescription className="text-center">{text}</DialogDescription>
    </DialogHeader>
  );
}

/** iPad Service (admin) login – opened via the logo. Only the admin account is accepted. */
export function AdminLoginDialog({ open, onOpenChange }: Props) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!isAllowedEmail(email)) return setError("Dieser Zugang ist nur für das iPad-Service-Konto.");
    if (!password) return setError("Bitte Passwort eingeben.");
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    setBusy(false);
    if (error) return setError("E-Mail-Adresse oder Passwort ist falsch.");
    setPassword("");
    toast.success("Als iPad Service angemeldet");
    onOpenChange(false);
    navigate({ to: "/dashboard" });
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setError(""); }}>
      <DialogContent className="max-w-sm rounded-2xl">
        <Header icon={Lock} title="iPad Service Anmeldung" text="Nur für das Admin-Konto." />
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="admin-email">E-Mail-Adresse</Label>
            <Input id="admin-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="admin-password">Passwort</Label>
            <Input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-11" />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="h-11 w-full" disabled={busy}>
            {busy && <Loader2 className="animate-spin" />} Anmelden
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Customer login with a one-time code by email. The account is created on first login. */
export function CustomerLoginDialog({ open, onOpenChange }: Props) {
  const navigate = useNavigate();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function reset() {
    setStep("email");
    setCode("");
    setError("");
  }

  async function submitEmail(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const parsed = z.string().trim().toLowerCase().email().max(255).safeParse(email);
    if (!parsed.success) return setError("Bitte eine gültige E-Mail-Adresse eingeben.");
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: parsed.data,
      options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/mein-konto` },
    });
    setBusy(false);
    if (error) {
      return setError(error.status === 429 ? "Zu viele Anfragen. Bitte kurz warten und erneut versuchen." : "Der Code konnte nicht gesendet werden.");
    }
    setStep("code");
    toast.success("Code wurde gesendet. Bitte E-Mails prüfen.");
  }

  async function submitCode(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const token = code.replace(/\s/g, "");
    if (!/^\d{6,10}$/.test(token)) return setError("Bitte den Code aus der E-Mail eingeben.");
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token, type: "email" });
    setBusy(false);
    if (error) return setError("Der Code ist ungültig oder abgelaufen.");
    toast.success("Erfolgreich angemeldet");
    onOpenChange(false);
    reset();
    navigate({ to: "/mein-konto" });
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) reset(); }}>
      <DialogContent className="max-w-sm rounded-2xl">
        <Header
          icon={step === "email" ? Mail : ShieldCheck}
          title="Kundenanmeldung"
          text={step === "email" ? "Gib deine E-Mail-Adresse ein. Du erhältst einen Einmalcode." : `Wir haben einen Code an ${email.trim()} gesendet.`}
        />
        {step === "email" ? (
          <div className="space-y-3">
            <Button type="button" variant="outline" className="h-11 w-full" disabled={busy} onClick={async () => { setBusy(true); const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/mein-konto` } }); setBusy(false); if (error) setError("Google-Anmeldung ist derzeit nicht verfügbar."); }}>Mit Google anmelden</Button>
            <p className="text-center text-xs text-muted-foreground">oder mit E-Mail-Adresse</p>
          <form onSubmit={submitEmail} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="customer-email">E-Mail-Adresse</Label>
              <Input id="customer-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11" />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="h-11 w-full" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />} Code senden
            </Button>
          </form>
          </div>
        ) : (
          <form onSubmit={submitCode} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="customer-code">Einmalcode</Label>
              <Input id="customer-code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} className="h-12 text-center text-xl tracking-[0.4em]" maxLength={10} />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="h-11 w-full" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />} Anmelden
            </Button>
            <Button type="button" variant="ghost" className="w-full" onClick={reset}>Code erneut senden</Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
