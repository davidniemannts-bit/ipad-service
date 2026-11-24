import { useEffect, useState } from "react";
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

function GoogleMark() {
  return <svg viewBox="0 0 48 48" aria-hidden="true" className="h-5 w-5 shrink-0">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/>
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.91c-.58 2.96-2.25 5.48-4.73 7.18l7.64 5.93c4.46-4.12 7.16-10.2 7.16-17.58Z"/>
    <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.97-6.19Z"/>
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.87l-7.64-5.93c-2.12 1.42-4.84 2.26-8.26 2.26-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/>
  </svg>;
}

function GoogleSignInButton({ onClick, disabled = false }: { onClick: () => void; disabled?: boolean }) {
  return <Button type="button" variant="outline" className="h-11 w-full justify-center gap-3 border-border bg-white font-medium text-foreground shadow-sm hover:bg-muted/40" disabled={disabled} onClick={onClick}>
    <GoogleMark /> Mit Google anmelden
  </Button>;
}
function Header({ icon: Icon, title, text }: { icon: typeof Mail; title: string; text: string }) {
  return <DialogHeader><div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary"><Icon className="h-5 w-5" /></div><DialogTitle className="text-center">{title}</DialogTitle><DialogDescription className="text-center">{text}</DialogDescription></DialogHeader>;
}
export function AdminLoginDialog({ open, onOpenChange }: Props) {
  const navigate=useNavigate();const [email,setEmail]=useState("");const [password,setPassword]=useState("");const [error,setError]=useState("");const [busy,setBusy]=useState(false);
  async function submit(e:React.FormEvent){e.preventDefault();setError("");if(!isAllowedEmail(email))return setError("Dieser Zugang ist nur für das iPad-Service-Konto.");if(!password)return setError("Bitte Passwort eingeben.");setBusy(true);const {error}=await supabase.auth.signInWithPassword({email:email.trim().toLowerCase(),password});setBusy(false);if(error)return setError("E-Mail-Adresse oder Passwort ist falsch.");setPassword("");toast.success("Als iPad Service angemeldet");onOpenChange(false);navigate({to:"/dashboard"});}
  return <Dialog open={open} onOpenChange={o=>{onOpenChange(o);if(!o)setError("");}}><DialogContent className="max-w-sm rounded-2xl"><Header icon={Lock} title="iPad Service Anmeldung" text="Nur für das Admin-Konto."/><form onSubmit={submit} className="space-y-4"><div className="space-y-2"><Label htmlFor="admin-email">E-Mail-Adresse</Label><Input id="admin-email" type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} className="h-11"/></div><div className="space-y-2"><Label htmlFor="admin-password">Passwort</Label><Input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} className="h-11"/></div>{error&&<p className="text-sm text-destructive">{error}</p>}<Button type="submit" className="h-11 w-full" disabled={busy}>{busy&&<Loader2 className="animate-spin"/>} Anmelden</Button></form></DialogContent></Dialog>;
}
type CustomerMode="signin"|"signup"|"reset"|"code";
export function CustomerLoginDialog({open,onOpenChange}:Props){
  const navigate=useNavigate();const [mode,setMode]=useState<CustomerMode>("signin");const [email,setEmail]=useState("");const [password,setPassword]=useState("");const [confirm,setConfirm]=useState("");const [code,setCode]=useState("");const [error,setError]=useState("");const [notice,setNotice]=useState("");const [busy,setBusy]=useState(false);
  useEffect(()=>{const {data}=supabase.auth.onAuthStateChange((event,session)=>{if(event==="PASSWORD_RECOVERY"){setMode("reset");setEmail(session?.user.email??"");setNotice("Lege jetzt dein neues Passwort fest.");onOpenChange(true);}});return()=>data.subscription.unsubscribe();},[onOpenChange]);
  function reset(){setMode("signin");setPassword("");setConfirm("");setCode("");setError("");setNotice("");}
  function normalizedEmail(){const p=z.string().trim().toLowerCase().email().max(255).safeParse(email);if(!p.success){setError("Bitte eine gültige E-Mail-Adresse eingeben.");return null;}return p.data;}
  async function done(msg:string){toast.success(msg);onOpenChange(false);reset();navigate({to:"/reparatur-anfrage"});}
  async function submit(e:React.FormEvent){e.preventDefault();setError("");setNotice("");const mail=normalizedEmail();if(!mail)return;
    if(mode==="signup"||mode==="reset"){if(password.length<8)return setError("Das Passwort muss mindestens 8 Zeichen lang sein.");if(password!==confirm)return setError("Die Passwörter stimmen nicht überein.");}
    setBusy(true);
    if(mode==="signin"){const {error}=await supabase.auth.signInWithPassword({email:mail,password});setBusy(false);if(error)return setError("Anmeldung fehlgeschlagen. Prüfe deine Angaben oder nutze „Passwort vergessen“.");return done("Erfolgreich angemeldet.");}
    if(mode==="signup"){const {data,error}=await supabase.auth.signUp({email:mail,password,options:{emailRedirectTo:window.location.origin+"/reparatur-anfrage"}});setBusy(false);if(error)return setError(error.message.includes("already registered")?"Für diese E-Mail gibt es bereits ein Konto. Melde dich an oder setze dein Passwort zurück.":"Konto konnte nicht erstellt werden.");if(data.session)return done("Konto erstellt und angemeldet.");setNotice("Bitte bestätige deine E-Mail über den Link in deinem Postfach. Danach kannst du dich anmelden.");return;}
    const {error}=await supabase.auth.updateUser({password});setBusy(false);if(error)return setError("Passwort konnte nicht gespeichert werden. Öffne zuerst den Link aus der Passwort-E-Mail.");return done("Dein Passwort wurde gespeichert.");
  }
  async function sendReset(){setError("");setNotice("");const mail=normalizedEmail();if(!mail)return;setBusy(true);const {error}=await supabase.auth.resetPasswordForEmail(mail,{redirectTo:window.location.origin+"/reparatur-anfrage"});setBusy(false);if(error)return setError("Die Passwort-E-Mail konnte nicht gesendet werden.");setNotice("Wir haben einen Link gesendet. Öffne ihn bitte in dieser App. Danach kannst du unten dein neues Passwort festlegen.");}
  async function sendCode(){setError("");const mail=normalizedEmail();if(!mail)return;setBusy(true);const {error}=await supabase.auth.signInWithOtp({email:mail,options:{shouldCreateUser:true,emailRedirectTo:window.location.origin+"/reparatur-anfrage"}});setBusy(false);if(error)return setError(error.status===429?"Zu viele Anfragen. Bitte kurz warten.":"Code konnte nicht gesendet werden.");setMode("code");toast.success("Einmalcode wurde gesendet.");}
  async function verifyCode(e:React.FormEvent){e.preventDefault();setError("");const mail=normalizedEmail();if(!mail)return;const token=code.replace(/\s/g,"");if(!/^\d{6,10}$/.test(token))return setError("Bitte den Einmalcode eingeben.");setBusy(true);const {error}=await supabase.auth.verifyOtp({email:mail,token,type:"email"});setBusy(false);if(error)return setError("Der Code ist ungültig oder abgelaufen.");return done("Erfolgreich angemeldet.");}
  async function google(){setError("");setBusy(true);const {error}=await supabase.auth.signInWithOAuth({provider:"google",options:{redirectTo:window.location.origin+"/reparatur-anfrage"}});setBusy(false);if(error)setError("Google-Anmeldung ist noch nicht in Supabase aktiviert oder falsch konfiguriert. Bitte Provider-Einstellungen prüfen.");}
  const title=mode==="signup"?"Kundenkonto erstellen":mode==="reset"?"Passwort festlegen":mode==="code"?"E-Mail-Code eingeben":"Kundenanmeldung";
  const description=mode==="signup"?"Erstelle ein Konto mit eigener E-Mail-Adresse und Passwort.":mode==="reset"?"Fordere einen Link an oder speichere ein neues Passwort nach dem Öffnen des Links.":mode==="code"?"Gib den Code aus deiner E-Mail ein.":"Melde dich mit deinem bestehenden Kundenkonto an.";
  return <Dialog open={open} onOpenChange={o=>{onOpenChange(o);if(!o)reset();}}><DialogContent className="max-w-sm rounded-2xl"><Header icon={mode==="code"?ShieldCheck:Mail} title={title} text={description}/><div className="space-y-3">
    {(mode==="signin"||mode==="signup")&&<GoogleSignInButton disabled={busy} onClick={()=>void google()}/>}
    {(mode==="signin"||mode==="signup")&&<p className="text-center text-xs text-muted-foreground">oder mit E-Mail-Adresse</p>}
    {mode==="code"?<form onSubmit={verifyCode} className="space-y-3"><div className="space-y-2"><Label htmlFor="customer-code">Einmalcode</Label><Input id="customer-code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e=>setCode(e.target.value)} maxLength={10} className="h-12 text-center text-xl tracking-[0.4em]"/></div>{error&&<p className="text-sm text-destructive">{error}</p>}<Button className="w-full" disabled={busy}>{busy&&<Loader2 className="animate-spin"/>} Code bestätigen</Button></form>:<form onSubmit={submit} className="space-y-3">
      <div className="space-y-2"><Label htmlFor="customer-email">E-Mail-Adresse</Label><Input id="customer-email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} className="h-11"/></div>
      <div className="space-y-2"><Label htmlFor="customer-password">{mode==="reset"?"Neues Passwort":"Passwort"} {mode==="signup"||mode==="reset"?"(mindestens 8 Zeichen)":""}</Label><Input id="customer-password" type="password" required autoComplete={mode==="signin"?"current-password":"new-password"} value={password} onChange={e=>setPassword(e.target.value)} className="h-11"/></div>
      {(mode==="signup"||mode==="reset")&&<div className="space-y-2"><Label htmlFor="customer-confirm">Passwort wiederholen</Label><Input id="customer-confirm" type="password" required autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} className="h-11"/></div>}
      {error&&<p className="text-sm text-destructive">{error}</p>}{notice&&<p className="text-sm text-muted-foreground">{notice}</p>}
      {mode==="reset"&&<Button type="button" variant="outline" className="w-full" disabled={busy} onClick={()=>void sendReset()}>{busy&&<Loader2 className="animate-spin"/>} Passwort-Link per E-Mail senden</Button>}
      <Button type="submit" className="w-full" disabled={busy}>{busy&&<Loader2 className="animate-spin"/>}{mode==="signup"?"Konto erstellen":mode==="reset"?"Neues Passwort speichern":"Anmelden"}</Button>
    </form>}
    {mode==="signin"&&<div className="flex flex-wrap justify-center gap-x-3 gap-y-2 text-sm"><button className="text-primary hover:underline" onClick={()=>{setMode("signup");setError("");setNotice("");}}>Konto erstellen</button><button className="text-primary hover:underline" onClick={()=>{setMode("reset");setError("");setNotice("");}}>Passwort vergessen / festlegen</button><button className="text-primary hover:underline" onClick={()=>{setMode("code");setError("");}}>Mit E-Mail-Code</button></div>}
    {mode==="signup"&&<button className="w-full text-sm text-primary hover:underline" onClick={()=>{setMode("signin");setError("");}}>Ich habe bereits ein Konto</button>}
    {(mode==="reset"||mode==="code")&&<button className="w-full text-sm text-primary hover:underline" onClick={()=>{setMode("signin");setError("");setNotice("");}}>Zurück zur Anmeldung</button>}
  </div></DialogContent></Dialog>;
}
