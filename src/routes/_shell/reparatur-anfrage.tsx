import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, PageHeader, Panel } from "@/components/kit";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_shell/reparatur-anfrage")({
  head: () => ({ meta: [{ title: "Reparaturanfrage – iPad Service" }] }),
  component: RepairRequestPage,
});

function RepairRequestPage() {
  const [f,setF]=useState({first_name:"",last_name:"",email:"",phone:"",device:"iPad",model:"",issue:""});
  const [busy,setBusy]=useState(false);
  const [sent,setSent]=useState(false);
  async function submit(e:React.FormEvent){
    e.preventDefault(); setBusy(true);
    const {error}=await (supabase as any).rpc("submit_repair_request",{
      _first_name:f.first_name,_last_name:f.last_name,_email:f.email,_phone:f.phone,
      _device:f.device,_model:f.model,_issue:f.issue,_signature_data:null,
    });
    setBusy(false);
    if(error){toast.error(error.message.includes("Zu viele")?error.message:"Anfrage konnte nicht gesendet werden. Bitte Eingaben prüfen.");return;}
    setSent(true);
  }
  if(sent) return <Panel className="mx-auto max-w-2xl space-y-3 p-6 text-center"><h1 className="text-2xl font-semibold">Anfrage eingegangen</h1><p className="text-muted-foreground">Vielen Dank! Deine Reparaturanfrage wird vom iPad-Service-Team geprüft. Erst nach der Genehmigung wird ein Reparaturauftrag angelegt.</p></Panel>;
  return <div className="mx-auto max-w-2xl"><PageHeader title="Reparatur anfragen" description="Sende uns deine Anfrage. Du brauchst dafür kein Kundenkonto."/><Panel className="p-5"><form onSubmit={submit} className="space-y-4">
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Vorname *"><Input required maxLength={100} value={f.first_name} onChange={e=>setF({...f,first_name:e.target.value})}/></Field>
      <Field label="Nachname *"><Input required maxLength={100} value={f.last_name} onChange={e=>setF({...f,last_name:e.target.value})}/></Field>
      <Field label="E-Mail-Adresse *"><Input required type="email" maxLength={255} value={f.email} onChange={e=>setF({...f,email:e.target.value})}/></Field>
      <Field label="Telefon (optional)"><Input type="tel" value={f.phone} onChange={e=>setF({...f,phone:e.target.value})}/></Field>
      <Field label="Gerät *"><select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={f.device} onChange={e=>setF({...f,device:e.target.value})}><option>iPad</option><option>iPhone</option><option>Mac</option><option>Sonstiges</option></select></Field>
      <Field label="Modell"><Input maxLength={100} placeholder="z. B. iPad 10. Generation" value={f.model} onChange={e=>setF({...f,model:e.target.value})}/></Field>
    </div>
    <Field label="Fehlerbeschreibung *"><Textarea required minLength={5} maxLength={2000} rows={5} placeholder="Beschreibe möglichst genau, was nicht funktioniert …" value={f.issue} onChange={e=>setF({...f,issue:e.target.value})}/></Field>
    <p className="text-xs text-muted-foreground">Mit dem Absenden wird zunächst nur eine Anfrage übermittelt. Ein Auftrag entsteht erst, wenn die Verwaltung sie genehmigt.</p>
    <Button type="submit" className="w-full" disabled={busy}>{busy?"Wird gesendet …":"Reparaturanfrage senden"}</Button>
  </form></Panel></div>;
}
