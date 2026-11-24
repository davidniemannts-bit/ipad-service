import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, X, Search, RefreshCw, Inbox, ClipboardList, Clock3, CheckCircle2, XCircle, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader, Panel, Loading, ErrorBox, Empty, Pill } from "@/components/kit";
import { supabase } from "@/integrations/supabase/client";
import { useInvalidateAll } from "@/components/forms";

export const Route = createFileRoute("/_shell/reparaturanfragen")({
  head: () => ({ meta: [{ title: "Reparaturanfragen – iPad Service" }] }),
  component: RepairRequestsPage,
});

type RequestStatus = "pending" | "approved" | "rejected";
type RepairRequest = {
  id:string;first_name:string;last_name:string;email:string;phone:string|null;
  device:string;model:string|null;issue:string;signature_data:string|null;
  status:RequestStatus;decision_note:string|null;repair_order_id:string|null;
  created_at:string;decided_at:string|null;
};

function RepairRequestsPage(){
  const [filter,setFilter]=useState<"pending"|"all"|"approved"|"rejected">("pending");
  const [search,setSearch]=useState("");
  const [busyId,setBusyId]=useState<string|null>(null);
  const invalidate=useInvalidateAll();
  const {data,isLoading,error,refetch,isFetching}=useQuery({
    queryKey:["repair_requests"],
    queryFn:async()=>{
      // Never leave the admin screen in an endless spinner if Supabase is unreachable
      // or the database migration / RLS configuration is incomplete.
      const request=(supabase as any).from("repair_requests").select("*").order("created_at",{ascending:false});
      const timeout=new Promise<never>((_,reject)=>setTimeout(
        ()=>reject(new Error("Zeitüberschreitung beim Laden der Reparaturanfragen. Bitte prüfe die Supabase-Verbindung sowie Migration 0013 und die Admin-Berechtigung.")),
        15000
      ));
      const result=await Promise.race([request,timeout]);
      if(result.error)throw result.error;
      return (result.data??[]) as RepairRequest[];
    },
    retry:false,
    staleTime:10000,
  });
  const counts=useMemo(()=>({
    pending:(data??[]).filter(r=>r.status==="pending").length,
    approved:(data??[]).filter(r=>r.status==="approved").length,
    rejected:(data??[]).filter(r=>r.status==="rejected").length,
  }),[data]);
  const rows=useMemo(()=>{
    const q=search.trim().toLocaleLowerCase("de-DE");
    return (data??[]).filter(r=>{
      if(filter!=="all"&&r.status!==filter)return false;
      if(!q)return true;
      return [r.first_name,r.last_name,r.email,r.phone??"",r.device,r.model??"",r.issue].some(v=>v.toLocaleLowerCase("de-DE").includes(q));
    });
  },[data,filter,search]);

  async function decide(id:string,decision:"approved"|"rejected"){
    setBusyId(id);
    const note=decision==="rejected"?"Von der Verwaltung abgelehnt":null;
    const {error}=await (supabase as any).rpc("decide_repair_request",{_request_id:id,_decision:decision,_note:note});
    setBusyId(null);
    if(error){
      toast.error(error.message?.includes("bereits")?"Diese Anfrage wurde bereits bearbeitet. Bitte aktualisieren.":"Entscheidung konnte nicht gespeichert werden. Prüfe Datenbankmigration und Admin-Berechtigung.");
      await refetch();return;
    }
    toast.success(decision==="approved"?"Anfrage genehmigt – Reparaturauftrag wurde angelegt.":"Anfrage abgelehnt.");
    await refetch();void invalidate();
  }

  return <div className="space-y-5">
    <PageHeader title="Reparaturanfragen" description="Hier landen alle eingereichten Kundenanfragen. Prüfe Gerät, Fehlerbeschreibung und Unterschrift, bevor du entscheidest." action={<Button variant="outline" onClick={()=>void refetch()} disabled={isFetching}><RefreshCw className={isFetching?"mr-2 h-4 w-4 animate-spin":"mr-2 h-4 w-4"}/>Aktualisieren</Button>}/>
    <div className="grid gap-3 sm:grid-cols-3">
      <Panel className="flex items-center gap-3 p-4"><div className="rounded-xl bg-warning/10 p-2 text-warning"><Clock3 className="h-5 w-5"/></div><div><p className="text-2xl font-semibold tabular-nums">{counts.pending}</p><p className="text-xs text-muted-foreground">Offen zur Prüfung</p></div></Panel>
      <Panel className="flex items-center gap-3 p-4"><div className="rounded-xl bg-success/10 p-2 text-success"><CheckCircle2 className="h-5 w-5"/></div><div><p className="text-2xl font-semibold tabular-nums">{counts.approved}</p><p className="text-xs text-muted-foreground">Genehmigt</p></div></Panel>
      <Panel className="flex items-center gap-3 p-4"><div className="rounded-xl bg-destructive/10 p-2 text-destructive"><XCircle className="h-5 w-5"/></div><div><p className="text-2xl font-semibold tabular-nums">{counts.rejected}</p><p className="text-xs text-muted-foreground">Abgelehnt</p></div></Panel>
    </div>
    <div className="flex flex-wrap gap-2">
      {([{value:"pending",label:"Offen",count:counts.pending},{value:"all",label:"Alle",count:(data??[]).length},{value:"approved",label:"Genehmigt",count:counts.approved},{value:"rejected",label:"Abgelehnt",count:counts.rejected}] as const).map(t=><Button key={t.value} size="sm" variant={filter===t.value?"default":"outline"} onClick={()=>setFilter(t.value)}>{t.label}<span className="ml-1 opacity-70">{t.count}</span></Button>)}
    </div>
    <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><Input className="h-11 rounded-xl pl-9" placeholder="Name, E-Mail, Gerät oder Fehler suchen …" value={search} onChange={e=>setSearch(e.target.value)}/></div>
    {isLoading?<Loading/>:error?<div className="space-y-3"><ErrorBox error={error}/><Button variant="outline" onClick={()=>void refetch()} disabled={isFetching}><RefreshCw className="mr-2 h-4 w-4"/>Erneut versuchen</Button></div>:rows.length===0?
      <Empty icon={Inbox} title={data?.length?"Keine passenden Anfragen":"Noch keine Reparaturanfragen"} text={data?.length?"Ändere den Filter oder Suchbegriff.":"Sobald jemand das öffentliche Reparaturformular absendet, erscheint die Anfrage hier zur Prüfung."}/>:
      <div className="grid gap-4">
        {rows.map(r=><Panel key={r.id} className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">{r.first_name} {r.last_name}</h2><Pill tone={r.status==="pending"?"warning":r.status==="approved"?"success":"danger"}>{r.status==="pending"?"Offen":r.status==="approved"?"Genehmigt":"Abgelehnt"}</Pill></div><p className="mt-1 text-sm text-muted-foreground">{r.device}{r.model?" · "+r.model:""} · Eingegangen am {new Date(r.created_at).toLocaleString("de-DE")}</p></div>
            <span className="text-xs text-muted-foreground">Anfrage {r.id.slice(0,8).toUpperCase()}</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-muted/40 p-3"><p className="mb-1 text-xs font-medium text-muted-foreground">Kontakt</p><p className="break-all text-sm">{r.email}</p>{r.phone&&<p className="text-sm">{r.phone}</p>}</div>
            <div className="rounded-xl bg-muted/40 p-3"><p className="mb-1 text-xs font-medium text-muted-foreground">Gerät</p><p className="text-sm font-medium">{r.device}{r.model?" · "+r.model:""}</p></div>
          </div>
          <div><p className="mb-1 text-xs font-medium text-muted-foreground">Fehlerbeschreibung</p><p className="whitespace-pre-wrap break-words text-sm">{r.issue}</p></div>
          {r.signature_data?<div className="space-y-1"><p className="text-xs font-medium text-muted-foreground">Handschriftliche Kundenunterschrift</p><div className="inline-flex max-w-full rounded-xl border bg-white p-2"><img src={r.signature_data} alt="Unterschrift des Kunden" className="h-24 max-w-full object-contain"/></div></div>:<p className="text-sm text-destructive">Keine Unterschrift in der Anfrage gespeichert.</p>}
          {r.decision_note&&<p className="rounded-lg bg-muted p-3 text-sm"><strong>Notiz:</strong> {r.decision_note}</p>}
          {r.status==="pending"?<div className="flex flex-col gap-2 border-t pt-3 sm:flex-row sm:justify-end">
            <Button variant="destructive" disabled={busyId===r.id} onClick={()=>void decide(r.id,"rejected")}><X className="mr-1 h-4 w-4"/>Ablehnen</Button>
            <Button disabled={busyId===r.id} onClick={()=>void decide(r.id,"approved")}>{busyId===r.id?"Wird gespeichert …":<><Check className="mr-1 h-4 w-4"/>Genehmigen und Auftrag anlegen</>}</Button>
          </div>:<div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-sm text-muted-foreground"><span>{r.decided_at?"Entschieden am "+new Date(r.decided_at).toLocaleString("de-DE"):"Bereits entschieden"}</span>{r.repair_order_id&&<Link to="/auftraege" className="inline-flex items-center gap-1 text-primary hover:underline"><ClipboardList className="h-4 w-4"/>Zum Reparaturauftrag <ExternalLink className="h-3 w-3"/></Link>}</div>}
        </Panel>)}
      </div>}
  </div>;
}
