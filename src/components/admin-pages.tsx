import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Search, Pencil, Trash2, Package, ShoppingBag, Repeat, BarChart3, Settings, UserCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useCustomers, useProducts, useStats } from "@/lib/data";
import { customerName, depositStatus, errMsg, eur, fmtDateTime, paymentLabel, paymentMethods, productTypeLabel, productTypes, type Tables } from "@/lib/app";
import { FormDialog, moneySchema, num, useInvalidateAll } from "@/components/forms";
import { Empty, ErrorBox, Field, Loading, PageHeader, Panel, Pill, nativeSelect } from "@/components/kit";
import { z } from "zod";

function useRows<T>(key: string, table: "sales" | "deposits" | "loans") {
  return useQuery({ queryKey:[key], queryFn: async () => {
    const {data,error}=await supabase.from(table).select("*").order("created_at",{ascending:false});
    if(error) throw error; return data as T[];
  }});
}
const ProductSchema=z.object({name:z.string().trim().min(1).max(120),description:z.string().trim().max(1000),category:z.string().trim().max(80),product_type:z.enum(["verkauf","pfand","leih"]),price:moneySchema("Preis"),deposit_amount:moneySchema("Pfand"),stock:z.string().regex(/^\\d+$/,"Bestand muss eine ganze Zahl sein")});
type ProductForm=z.infer<typeof ProductSchema>;
export function ProductsPage(){
 const {data,isLoading,error}=useProducts(), invalidate=useInvalidateAll();
 const [q,setQ]=useState(""),[edit,setEdit]=useState<Tables<"products">|null>(null),[open,setOpen]=useState(false),[busy,setBusy]=useState(false);
 const [f,setF]=useState<ProductForm>({name:"",description:"",category:"",product_type:"verkauf",price:"",deposit_amount:"0",stock:"0"});
 const list=(data??[]).filter(p=>[p.name,p.category,p.description].some(v=>v?.toLowerCase().includes(q.toLowerCase())));
 function start(p:Tables<"products">|null){setEdit(p);setF(p?{name:p.name,description:p.description??"",category:p.category??"",product_type:p.product_type,price:String(p.price).replace(".",","),deposit_amount:String(p.deposit_amount).replace(".",","),stock:String(p.stock)}:{name:"",description:"",category:"",product_type:"verkauf",price:"",deposit_amount:"0",stock:"0"});setOpen(true);}
 async function save(){const p=ProductSchema.safeParse(f);if(!p.success){toast.error(p.error.issues[0]?.message??"Eingaben prüfen");return;}setBusy(true);const d=p.data;const row={name:d.name,description:d.description||null,category:d.category||null,product_type:d.product_type,price:num(d.price),deposit_amount:num(d.deposit_amount),stock:Number(d.stock),active:true};const r=edit?await supabase.from("products").update(row).eq("id",edit.id):await supabase.from("products").insert(row);setBusy(false);if(r.error){toast.error(errMsg(r.error));return;}toast.success("Produkt gespeichert");setOpen(false);void invalidate();}
 async function remove(id:string){const r=await supabase.from("products").update({active:false}).eq("id",id);if(r.error)toast.error(errMsg(r.error));else{toast.success("Produkt deaktiviert");void invalidate();}}
 return <><PageHeader title="Produkte" description={`${data?.length??0} Produkte im Sortiment`} action={<Button onClick={()=>start(null)}><Plus/> Produkt anlegen</Button>}/><Input placeholder="Produkte suchen …" value={q} onChange={e=>setQ(e.target.value)} className="mb-4"/>{isLoading?<Loading/>:error?<ErrorBox error={error}/>:list.length===0?<Empty icon={Package} title="Keine Produkte" text="Lege dein erstes Produkt an."/>:<Panel className="divide-y overflow-hidden">{list.map(p=><div key={p.id} className="flex flex-wrap items-center gap-3 p-4"><div className="min-w-0 flex-1"><p className="font-medium">{p.name}</p><p className="text-xs text-muted-foreground">{productTypeLabel(p.product_type)} · Bestand {p.stock}{p.category? ` · ${p.category}`:""}</p></div><div className="text-right"><p className="font-semibold">{eur(p.price)}</p>{p.deposit_amount>0&&<p className="text-xs text-muted-foreground">Pfand {eur(p.deposit_amount)}</p>}</div><Button size="icon" variant="ghost" onClick={()=>start(p)} aria-label="Bearbeiten"><Pencil/></Button><Button size="icon" variant="ghost" onClick={()=>void remove(p.id)} aria-label="Deaktivieren"><Trash2/></Button></div>)}</Panel>}
 <FormDialog open={open} onOpenChange={setOpen} title={edit?"Produkt bearbeiten":"Produkt anlegen"} onSubmit={save} busy={busy} wide>
 <div className="grid gap-3 sm:grid-cols-2"><Field label="Name *"><Input value={f.name} onChange={e=>setF({...f,name:e.target.value})}/></Field><Field label="Kategorie"><Input value={f.category} onChange={e=>setF({...f,category:e.target.value})}/></Field><Field label="Produkttyp"><select className={nativeSelect} value={f.product_type} onChange={e=>setF({...f,product_type:e.target.value as ProductForm["product_type"]})}>{productTypes.map(t=><option key={t.value} value={t.value}>{t.label}</option>)}</select></Field><Field label="Verkaufspreis (€)"><Input value={f.price} onChange={e=>setF({...f,price:e.target.value})}/></Field><Field label="Pfandbetrag (€)"><Input value={f.deposit_amount} onChange={e=>setF({...f,deposit_amount:e.target.value})}/></Field><Field label="Lagerbestand"><Input inputMode="numeric" value={f.stock} onChange={e=>setF({...f,stock:e.target.value})}/></Field></div><Field label="Beschreibung"><Textarea value={f.description} onChange={e=>setF({...f,description:e.target.value})}/></Field></FormDialog></>;
}

export function SalesPage(){
 const {data,isLoading,error}=useRows<Tables<"sales">>("sales","sales");
 const invalidate=useInvalidateAll(),{data:products}=useProducts(),{data:customers}=useCustomers();
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[q,setQ]=useState("");
 const [productId,setProductId]=useState(""),[customerId,setCustomerId]=useState(""),[qty,setQty]=useState("1"),[method,setMethod]=useState<Tables<"sales">["payment_method"]>("bar"),[notes,setNotes]=useState("");
 const list=(data??[]).filter(s=>String(s.sale_no).includes(q)||s.notes?.toLowerCase().includes(q.toLowerCase()));
 const product=products?.find(p=>p.id===productId);
 async function save(){if(!product||Number(qty)<1||!Number.isInteger(Number(qty))){toast.error("Produkt und gültige Menge auswählen");return;}setBusy(true);if(!customerId){setBusy(false);toast.error("Bitte einen Kunden auswählen");return;}const r=await supabase.rpc("record_sale",{_client_ref:crypto.randomUUID(),_customer_id:customerId,_items:[{product_id:product.id,quantity:Number(qty)}],_notes:notes,_payment_method:method,_sold_at:new Date().toISOString()});setBusy(false);if(r.error){toast.error(errMsg(r.error));return;}toast.success("Verkauf gebucht");setOpen(false);setProductId("");setQty("1");setNotes("");void invalidate();}
 return <><PageHeader title="Verkäufe" description="Verkäufe erfassen und Belege nachvollziehen" action={<Button onClick={()=>setOpen(true)}><Plus/> Verkauf erfassen</Button>}/><Input className="mb-4" placeholder="Verkaufsnummer oder Notiz suchen …" value={q} onChange={e=>setQ(e.target.value)}/>{isLoading?<Loading/>:error?<ErrorBox error={error}/>:list.length===0?<Empty icon={ShoppingBag} title="Noch keine Verkäufe"/>:<Panel className="divide-y overflow-hidden">{list.map(s=><div key={s.id} className="flex flex-wrap justify-between gap-3 p-4"><div><p className="font-medium">Verkauf #{s.sale_no}</p><p className="text-xs text-muted-foreground">{fmtDateTime(s.sold_at)} · {paymentLabel(s.payment_method)}{s.customer_id? ` · ${customers?.find(c=>c.id===s.customer_id)?.first_name??"Kunde"}`:""}</p>{s.cancelled_at&&<Pill tone="danger">Storniert</Pill>}</div><p className="font-semibold">{eur(s.total)}</p></div>)}</Panel>}
 <FormDialog open={open} onOpenChange={setOpen} title="Neuer Verkauf" onSubmit={save} busy={busy}><Field label="Produkt"><select className={nativeSelect} value={productId} onChange={e=>setProductId(e.target.value)}><option value="">Produkt wählen …</option>{products?.filter(p=>p.active&&p.product_type!=="leih").map(p=><option key={p.id} value={p.id}>{p.name} · {eur(p.price)}</option>)}</select></Field><Field label="Menge"><Input inputMode="numeric" value={qty} onChange={e=>setQty(e.target.value)}/></Field><Field label="Kunde (optional)"><select className={nativeSelect} value={customerId} onChange={e=>setCustomerId(e.target.value)}><option value="">Ohne Kunde</option>{customers?.map(c=><option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>)}</select></Field><Field label="Zahlungsart"><select className={nativeSelect} value={method} onChange={e=>setMethod(e.target.value as typeof method)}>{paymentMethods.map(p=><option key={p.value} value={p.value}>{p.label}</option>)}</select></Field><Field label="Notiz"><Textarea value={notes} onChange={e=>setNotes(e.target.value)}/></Field>{product&&<p className="text-sm font-semibold">Zwischensumme: {eur(product.price*Number(qty||0))}</p>}</FormDialog></>;
}

export function DepositsPage(){
 const {data,isLoading,error}=useRows<Tables<"deposits">>("deposits","deposits"),invalidate=useInvalidateAll(),{data:customers}=useCustomers();
 async function close(d:Tables<"deposits">){const r=await supabase.rpc("refund_deposit",{_deposit_id:d.id});if(r.error)toast.error(errMsg(r.error));else{toast.success("Pfand zurückerstattet");void invalidate();}}
 return <><PageHeader title="Pfandverwaltung" description="Hinterlegte Beträge getrennt vom Umsatz verwalten"/>{isLoading?<Loading/>:error?<ErrorBox error={error}/>:!data?.length?<Empty icon={Repeat} title="Keine Pfandvorgänge"/>:<Panel className="divide-y overflow-hidden">{data.map(d=><div key={d.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-medium">{d.product_name}</p><p className="text-xs text-muted-foreground">{customers?.find(c=>c.id===d.customer_id)?.first_name??"Kunde"} · {fmtDateTime(d.issued_at)}</p><Pill tone={depositStatus(d.status).tone}>{depositStatus(d.status).label}</Pill></div><div className="flex items-center gap-3"><b>{eur(d.amount)}</b>{d.status==="aktiv"&&<Button size="sm" onClick={()=>void close(d)}>Pfand erstatten</Button>}</div></div>)}</Panel>}</>;
}

export function StatisticsPage(){
 const {data,isLoading,error}=useStats();
 return <><PageHeader title="Statistiken" description="Umsatz, Verkäufe, Reparaturen und Pfand im Überblick"/>{isLoading?<Loading/>:error?<ErrorBox error={error}/>:data&&<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[["Umsatz heute",eur(data.kpis.revenue_today)],["Umsatz diesen Monat",eur(data.kpis.revenue_month)],["Gesamtumsatz",eur(data.kpis.revenue_total)],["Verkäufe",String(data.kpis.sales_count)],["Offene Aufträge",String(data.kpis.open_orders)],["Pfandbestand",eur(data.kpis.deposit_held)],["Kunden",String(data.kpis.customers)],["Abgeschlossene Reparaturen",String(data.kpis.done_orders)],["Offene Pfandrückgaben",String(data.kpis.deposit_open_returns)]].map(([k,v])=><Panel key={k} className="p-5"><p className="text-sm text-muted-foreground">{k}</p><p className="mt-2 text-2xl font-semibold">{v}</p></Panel>)}</div>}<p className="mt-4 text-xs text-muted-foreground">Pfand wird nicht als Umsatz gezählt. Kennzahlen stammen aus der Statistikfunktion der Datenbank.</p></>;
}

export function SettingsPage(){
 const [name,setName]=useState("iPad Service"),[address,setAddress]=useState(""),[phone,setPhone]=useState(""),[email,setEmail]=useState("");
 return <><PageHeader title="Einstellungen" description="Angaben und Grundeinstellungen des Betriebs"/><Panel className="max-w-2xl space-y-4 p-5"><Field label="Betriebsname"><Input value={name} onChange={e=>setName(e.target.value)}/></Field><Field label="Adresse"><Input value={address} onChange={e=>setAddress(e.target.value)}/></Field><Field label="Telefon"><Input value={phone} onChange={e=>setPhone(e.target.value)}/></Field><Field label="Kontakt-E-Mail"><Input type="email" value={email} onChange={e=>setEmail(e.target.value)}/></Field><p className="text-xs text-muted-foreground">Diese Felder sind derzeit nur lokal im Formular. Für dauerhaft gespeicherte Betriebseinstellungen muss zuerst eine passende Einstellungstabelle in Supabase eingerichtet werden.</p></Panel></>;
}

export function AccountPage(){
 const {data:{user}}=supabase.auth.getUser() as unknown as {data:{user:{email?:string}|null}};
 const [email,setEmail]=useState("");
 useEffect(()=>{void supabase.auth.getUser().then(({data})=>setEmail(data.user?.email??""));},[]);
 return <><PageHeader title="Mein Konto" description="Dein Kundenkonto"/><Panel className="max-w-xl p-5"><div className="flex items-center gap-3"><UserCircle className="h-10 w-10 text-muted-foreground"/><div><p className="font-medium">Angemeldetes Konto</p><p className="text-sm text-muted-foreground">{email||"Nicht angemeldet"}</p></div></div><p className="mt-4 text-sm text-muted-foreground">Kontodaten und Anmeldung werden über Supabase Auth verwaltet.</p><Button className="mt-4" variant="outline" onClick={()=>void supabase.auth.resetPasswordForEmail(email).then(({error})=>error?toast.error(errMsg(error)):toast.success("E-Mail zum Zurücksetzen wurde angefordert."))} disabled={!email}>Passwort zurücksetzen</Button></Panel></>;
}
