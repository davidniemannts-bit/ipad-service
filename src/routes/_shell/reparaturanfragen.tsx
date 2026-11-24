import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel, Loading, ErrorBox, Empty, Pill } from "@/components/kit";
import { supabase } from "@/integrations/supabase/client";
import { useInvalidateAll } from "@/components/forms";

export const Route = createFileRoute("/_shell/reparaturanfragen")({
  head: () => ({ meta: [{ title: "Reparaturanfragen – iPad Service" }] }),
  component: RepairRequestsPage,
});

function RepairRequestsPage(){
 const {data,isLoading,error,refetch}=useQuery({queryKey:["repair_requests"],queryFn:async()=>{
   const r=await (supabase as any).from("repair_requests").select("*").order("created_at",{ascending:false});
   if(r.error)throw r.error; return r.data;
 }});
 const invalidate=useInvalidateAll();
 async function decide(id:string,decision:"approved"|"rejected"){
   const note=decision==="rejected"?"Von der Verwaltung abgelehnt":null;
   const {error}=await (supabase as any).rpc("decide_repair_request",{_request_id:id,_decision:decision,_note:note});
   if(error){toast.error(error.message.includes("bereits")?error.message:"Entscheidung konnte nicht gespeichert werden.");return;}
   toast.success(decision==="approved"?"Anfrage genehmigt – Reparaturauftrag wurde angelegt.":"Anfrage abgelehnt.");
   await refetch(); void invalidate();
 }
 return <><PageHeader title="Reparaturanfragen" description="Prüfe Kundenanfragen und genehmige oder lehne sie ab."/>
 {isLoading?<Loading/>:error?<ErrorBox error={error}/>:!data?.length?<Empty icon={Check} title="Keine Anfragen" text="Neue Kundenanfragen erscheinen hier."/>:
 <div className="grid gap-3">{data.map((r:any)=><Panel key={r.id} className="space-y-3 p-4">
  <div className="flex flex-wrap items-center justify-between gap-2"><div className="font-semibold">{r.first_name} {r.last_name} · {r.device} {r.model??""}</div><Pill tone={r.status==="pending"?"warning":r.status==="approved"?"success":"danger"}>{r.status==="pending"?"Offen":r.status==="approved"?"Genehmigt":"Abgelehnt"}</Pill></div>
  <p className="text-sm">{r.issue}</p><p className="text-sm text-muted-foreground">{r.email}{r.phone?" · "+r.phone:""} · {new Date(r.created_at).toLocaleString("de-DE")}</p>
  {r.signature_data&&<div className="space-y-1"><p className="text-xs font-medium text-muted-foreground">Kundenunterschrift</p><div className="inline-block rounded-lg border bg-white p-2"><img src={r.signature_data} alt="Handschriftliche Unterschrift des Kunden" className="h-20 max-w-full object-contain"/></div></div>}
  {r.status==="pending"&&<div className="flex gap-2"><Button onClick={()=>void decide(r.id,"approved")}><Check/> Genehmigen</Button><Button variant="destructive" onClick={()=>void decide(r.id,"rejected")}><X/> Ablehnen</Button></div>}
  {r.repair_order_id&&<p className="text-xs text-muted-foreground">Reparaturauftrag wurde angelegt.</p>}
 </Panel>)}</div>}
 </>;
}
