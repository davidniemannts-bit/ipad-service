import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { CheckCircle2, Eraser, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, PageHeader, Panel } from "@/components/kit";
import { supabase } from "@/integrations/supabase/client";
import { isAtSchool, distanceMeters, SCHOOL_LOCATION } from "@/lib/location";

export const Route = createFileRoute("/_shell/reparatur-anfrage")({
  head: () => ({ meta: [{ title: "Reparaturanfrage – iPad Service" }] }),
  component: RepairRequestPage,
});

function RepairRequestPage() {
  const [f,setF]=useState({first_name:"",last_name:"",email:"",phone:"",device:"iPad",model:"",issue:""});
  const [signedInEmail,setSignedInEmail]=useState<string|null>(null);
  const [signatureReady,setSignatureReady]=useState(false);
  const [privacyAccepted,setPrivacyAccepted]=useState(false);
  const [busy,setBusy]=useState(false);
  const [sent,setSent]=useState(false);
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const drawing=useRef(false);

  useEffect(()=>{void supabase.auth.getSession().then(({data})=>{
    const mail=data.session?.user.email??null;
    if(mail){setSignedInEmail(mail);setF(prev=>({...prev,email:mail}));}
  });},[]);

  function point(e:React.PointerEvent<HTMLCanvasElement>){
    const rect=e.currentTarget.getBoundingClientRect();
    return {x:(e.clientX-rect.left)*(e.currentTarget.width/rect.width),y:(e.clientY-rect.top)*(e.currentTarget.height/rect.height)};
  }
  function startDraw(e:React.PointerEvent<HTMLCanvasElement>){
    const canvas=e.currentTarget;canvas.setPointerCapture(e.pointerId);const p=point(e);const ctx=canvas.getContext("2d");if(!ctx)return;
    drawing.current=true;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineWidth=5;ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="#111827";
  }
  function draw(e:React.PointerEvent<HTMLCanvasElement>){
    if(!drawing.current)return;const ctx=e.currentTarget.getContext("2d");if(!ctx)return;const p=point(e);ctx.lineTo(p.x,p.y);ctx.stroke();setSignatureReady(true);
  }
  function stopDraw(){drawing.current=false;}
  function clearSignature(){const canvas=canvasRef.current;if(canvas){canvas.getContext("2d")?.clearRect(0,0,canvas.width,canvas.height);}setSignatureReady(false);}
  async function verifySubmissionLocation(): Promise<boolean> {
    if (!("geolocation" in navigator)) {
      toast.error("Standortprüfung wird von diesem Gerät nicht unterstützt.");
      return false;
    }
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude, accuracy } = pos.coords;
          if (isAtSchool(latitude, longitude, accuracy)) { resolve(true); return; }
          const meters = distanceMeters(SCHOOL_LOCATION, { lat: latitude, lng: longitude });
          const distance = meters >= 1000 ? (meters / 1000).toLocaleString("de-DE", { maximumFractionDigits: 1 }) + " km" : Math.round(meters) + " m";
          toast.error("Die Anfrage kann nur an der Friedensschule Osnabrück eingereicht werden. Aktuelle Entfernung: ca. " + distance + ".");
          resolve(false);
        },
        (err) => {
          toast.error(err.code === err.PERMISSION_DENIED ? "Bitte erlaube den Standortzugriff, um die Reparaturanfrage einzureichen." : "Dein Standort konnte nicht geprüft werden. Bitte versuche es erneut.");
          resolve(false);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
      );
    });
  }

  async function submit(e:React.FormEvent){
    e.preventDefault();
    if(!signatureReady){toast.error("Bitte unterschreibe im Unterschriftsfeld.");return;}
    if(!privacyAccepted){toast.error("Bitte bestätige die Datenschutzhinweise.");return;}
    const signature=canvasRef.current?.toDataURL("image/png");
    if(!signature)return;
    setBusy(true);
    const locationApproved = await verifySubmissionLocation();
    if (!locationApproved) { setBusy(false); return; }
    const {error}=await (supabase as any).rpc("submit_repair_request",{
      _first_name:f.first_name,_last_name:f.last_name,_email:f.email,_phone:f.phone,
      _device:f.device,_model:f.model,_issue:f.issue,_signature_data:signature,_privacy_accepted:true,
    });
    setBusy(false);
    if(error){toast.error(error.message.includes("Zu viele")?error.message:"Anfrage konnte nicht gesendet werden. Bitte prüfe deine Angaben und versuche es erneut.");return;}
    setSent(true);
  }
  if(sent)return <Panel className="mx-auto max-w-2xl space-y-4 p-6 text-center"><CheckCircle2 className="mx-auto h-10 w-10 text-success"/><h1 className="text-2xl font-semibold">Anfrage eingegangen</h1><p className="text-muted-foreground">Vielen Dank! Deine Reparaturanfrage wurde übermittelt. Du erhältst eine Rückmeldung, sobald die Verwaltung sie geprüft hat. Erst nach der Genehmigung wird ein Reparaturauftrag angelegt.</p><Button asChild className="mt-2 w-full sm:w-auto"><Link to="/">Zur Startseite</Link></Button></Panel>;
  return <div className="mx-auto max-w-2xl">
    <PageHeader title="Reparatur anfragen" description="Fülle das Formular aus und unterschreibe direkt auf dem Bildschirm. Ein Kundenkonto ist nicht erforderlich."/>
    <Panel className="p-5"><form onSubmit={submit} className="space-y-5">
      <section className="space-y-3"><h2 className="font-semibold">Kontaktdaten</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Vorname *"><Input required maxLength={100} autoComplete="given-name" value={f.first_name} onChange={e=>setF({...f,first_name:e.target.value})}/></Field>
          <Field label="Nachname *"><Input required maxLength={100} autoComplete="family-name" value={f.last_name} onChange={e=>setF({...f,last_name:e.target.value})}/></Field>
          <Field label="E-Mail-Adresse *"><Input required type="email" maxLength={255} autoComplete="email" value={f.email} readOnly={!!signedInEmail} onChange={e=>setF({...f,email:e.target.value})}/>{signedInEmail&&<p className="text-xs text-muted-foreground">Mit deinem Konto angemeldet.</p>}</Field>
          <Field label="Telefonnummer (optional)"><Input type="tel" autoComplete="tel" maxLength={40} value={f.phone} onChange={e=>setF({...f,phone:e.target.value})}/></Field>
        </div>
      </section>
      <section className="space-y-3"><h2 className="font-semibold">Gerät und Reparatur</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Gerät *"><select required className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={f.device} onChange={e=>setF({...f,device:e.target.value})}><option>iPad</option><option>iPhone</option><option>Mac</option><option>Apple Watch</option><option>Sonstiges</option></select></Field>
          <Field label="Modell / Generation *"><Input required maxLength={100} placeholder="z. B. iPad 10. Generation" value={f.model} onChange={e=>setF({...f,model:e.target.value})}/></Field>
        </div>
        <Field label="Fehlerbeschreibung *"><Textarea required minLength={5} maxLength={2000} rows={5} placeholder="Was funktioniert nicht? Seit wann besteht das Problem? Was wurde bereits ausprobiert?" value={f.issue} onChange={e=>setF({...f,issue:e.target.value})}/></Field>
      </section>
      <section className="space-y-3"><div><h2 className="font-semibold">Handschriftliche Unterschrift *</h2><p className="text-sm text-muted-foreground">Unterschreibe mit dem Finger oder Apple Pencil im Feld.</p></div>
        <div className="overflow-hidden rounded-xl border bg-white"><canvas ref={canvasRef} width={1200} height={300} className="block h-40 w-full touch-none" onPointerDown={startDraw} onPointerMove={draw} onPointerUp={stopDraw} onPointerCancel={stopDraw} onPointerLeave={stopDraw} aria-label="Unterschriftsfeld"/></div>
        <div className="flex items-center justify-between"><span className="flex items-center gap-2 text-sm text-muted-foreground">{signatureReady?<><CheckCircle2 className="h-4 w-4 text-success"/> Unterschrift erfasst</>:<><PenLine className="h-4 w-4"/> Hier unterschreiben</>}</span><Button type="button" variant="outline" size="sm" onClick={clearSignature}><Eraser className="mr-1 h-4 w-4"/> Löschen</Button></div>
      </section>
      <div className="flex items-start gap-2 rounded-lg bg-muted/50 p-3"><Checkbox id="privacy-consent" checked={privacyAccepted} onCheckedChange={v=>setPrivacyAccepted(v===true)}/><label htmlFor="privacy-consent" className="text-sm leading-relaxed">Ich bestätige, dass meine Angaben zur Bearbeitung dieser Reparaturanfrage verwendet werden dürfen. *</label></div>
      <p className="text-xs text-muted-foreground">Mit dem Absenden entsteht noch kein Reparaturauftrag. Die Verwaltung prüft deine Anfrage und genehmigt oder lehnt sie ab.</p>
      <Button type="submit" className="w-full" disabled={busy}>{busy?"Anfrage wird übermittelt …":"Reparatur anfragen"}</Button>
    </form></Panel>
  </div>;
}
