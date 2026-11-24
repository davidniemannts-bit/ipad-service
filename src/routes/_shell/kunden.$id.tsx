import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Mail, Phone, MapPin, Wrench, Repeat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorBox, Loading, PageHeader, Panel, Pill } from "@/components/kit";
import { supabase } from "@/integrations/supabase/client";
import { customerName, depositStatus, eur, fmtDate, repairStatus } from "@/lib/app";

export const Route = createFileRoute("/_shell/kunden/$id")({ component: CustomerDetail });
function CustomerDetail(){
 const {id}=Route.useParams();
 const {data,isLoading,error}=useQuery({queryKey:["customer",id],queryFn:async()=>{
  const [c,o,d]=await Promise.all([
   supabase.from("customers").select("*").eq("id",id).single(),
   supabase.from("repair_orders").select("*").eq("customer_id",id).order("created_at",{ascending:false}),
   supabase.from("deposits").select("*").eq("customer_id",id).order("issued_at",{ascending:false})
  ]);
  if(c.error)throw c.error;if(o.error)throw o.error;if(d.error)throw d.error;
  return {customer:c.data,orders:o.data,deposits:d.data};
 }});
 if(isLoading)return <Loading/>;
 if(error)return <ErrorBox error={error}/>;
 if(!data)return null;
 const c=data.customer;
 return <><PageHeader title={customerName(c)} description="Kundenübersicht" action={<Button variant="outline" asChild><Link to="/kunden"><ArrowLeft/> Zur Kundenliste</Link></Button>}/>
 <Panel className="mb-6 space-y-3 p-5">{c.email&&<p className="flex items-center gap-2 text-sm"><Mail className="h-4 w-4 text-muted-foreground"/>{c.email}</p>}{c.phone&&<p className="flex items-center gap-2 text-sm"><Phone className="h-4 w-4 text-muted-foreground"/>{c.phone}</p>}{c.address&&<p className="flex items-center gap-2 text-sm"><MapPin className="h-4 w-4 text-muted-foreground"/>{c.address}</p>}<p className="text-xs text-muted-foreground">Kunde seit {fmtDate(c.created_at)}</p></Panel>
 <div className="grid gap-6 xl:grid-cols-2"><section><h2 className="mb-3 flex items-center gap-2 text-lg font-semibold"><Wrench/> Reparaturaufträge ({data.orders.length})</h2><Panel className="divide-y">{data.orders.length?data.orders.map(o=><div key={o.id} className="p-4"><div className="flex justify-between gap-2"><b>Auftrag #{o.order_no} · {o.device}</b><Pill tone={repairStatus(o.status).tone}>{repairStatus(o.status).label}</Pill></div><p className="mt-1 text-sm text-muted-foreground">{o.issue}</p><p className="mt-2 text-sm">{eur(o.price)} · {fmtDate(o.created_at)}</p></div>):<p className="p-4 text-sm text-muted-foreground">Keine Aufträge vorhanden.</p>}</Panel></section>
 <section><h2 className="mb-3 flex items-center gap-2 text-lg font-semibold"><Repeat/> Pfandvorgänge ({data.deposits.length})</h2><Panel className="divide-y">{data.deposits.length?data.deposits.map(d=><div key={d.id} className="flex justify-between gap-2 p-4"><div><b>{d.product_name}</b><p className="text-xs text-muted-foreground">{fmtDate(d.issued_at)}</p><Pill tone={depositStatus(d.status).tone}>{depositStatus(d.status).label}</Pill></div><b>{eur(d.amount)}</b></div>):<p className="p-4 text-sm text-muted-foreground">Keine Pfandvorgänge vorhanden.</p>}</Panel></section></div></>;
}
