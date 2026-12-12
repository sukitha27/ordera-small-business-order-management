import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ArrowUpRight, Inbox, FileText, Package, Truck, Wallet, AlertTriangle, CheckCircle2, RefreshCw, ListChecks, ShoppingBag } from "lucide-react";

export function SmartActionCenter({businessId}:{businessId:string}) {
 const [filter,setFilter]=useState("All");
 const q=useQuery({queryKey:["smart-action-center",businessId],refetchInterval:30000,queryFn:async()=>{
  const count=async(p:PromiseLike<{count:number|null;error:unknown}>)=>{const r=await p;if(r.error)throw r.error;return r.count??0;};
  const orders=()=>supabase.from("orders").select("id",{count:"exact",head:true}).eq("business_id",businessId).eq("is_inquiry",false);
  const products=()=>supabase.from("products").select("id",{count:"exact",head:true}).eq("business_id",businessId).eq("is_active",true);
  const [inquiries,slips,pending,confirmed,packed,unpaid,low,empty]=await Promise.all([
   count(supabase.from("orders").select("id",{count:"exact",head:true}).eq("business_id",businessId).eq("is_inquiry",true).neq("status","cancelled")),
   count(supabase.from("payment_slips").select("id",{count:"exact",head:true}).eq("business_id",businessId).eq("status","pending")),
   count(orders().eq("status","pending")),count(orders().eq("status","confirmed")),count(orders().eq("status","packed")),
   count(orders().eq("status","delivered").eq("payment_status","unpaid")),
   count(products().gt("stock",0).lte("stock",5)),count(products().lte("stock",0))
  ]);return {inquiries,slips,pending,confirmed,packed,unpaid,low,empty};
 }});
 const v=q.data;
 const tasks=v?[
 {key:"slips",n:v.slips,title:"Verify payment slips",desc:"Review submitted bank transfers",icon:FileText,priority:"Review",to:"/orders",search:{paymentFilter:"pending_verification",statusFilter:"all"}},
 {key:"inquiries",n:v.inquiries,title:"Respond to inquiries",desc:"Turn customer requests into orders",icon:Inbox,priority:"Review",to:"/inquiries",search:{view:"pending" as const}},
 {key:"unpaid",n:v.unpaid,title:"Reconcile delivered orders",desc:"Confirm outstanding payments",icon:Wallet,priority:"Review",to:"/orders",search:{statusFilter:"delivered",paymentFilter:"unpaid"}},
 {key:"packed",n:v.packed,title:"Dispatch packed orders",desc:"Prepare handover to your courier",icon:Truck,priority:"Fulfilment",to:"/orders",search:{statusFilter:"packed",paymentFilter:"all"}},
 {key:"pending",n:v.pending,title:"Confirm new orders",desc:"Review orders before packing",icon:ShoppingBag,priority:"Fulfilment",to:"/orders",search:{statusFilter:"pending",paymentFilter:"all"}},
 {key:"confirmed",n:v.confirmed,title:"Prepare packages",desc:"Pack confirmed customer orders",icon:Package,priority:"Fulfilment",to:"/orders",search:{statusFilter:"confirmed",paymentFilter:"all"}},
 {key:"empty",n:v.empty,title:"Restock sold out products",desc:"Review unavailable inventory",icon:AlertTriangle,priority:"Inventory",to:"/products",search:{}},
 {key:"low",n:v.low,title:"Review low stock",desc:"Active products with 1 to 5 units left",icon:Package,priority:"Inventory",to:"/products",search:{}}
 ].filter(x=>x.n>0):[];
 const groups=["All","Review","Fulfilment","Inventory"];
 const visible=tasks.filter(t=>filter==="All"||t.priority===filter);
 const total=tasks.reduce((sum,t)=>sum+t.n,0);
 const tones:Record<string,string>={Review:"bg-amber-500/10 text-amber-700 dark:text-amber-300",Fulfilment:"bg-blue-500/10 text-blue-700 dark:text-blue-300",Inventory:"bg-violet-500/10 text-violet-700 dark:text-violet-300"};
 return <section className="mb-6 overflow-hidden rounded-2xl border bg-card">
 <header className="relative overflow-hidden bg-[#102d25] px-5 py-6 text-white sm:px-7 sm:py-7">
 <svg aria-hidden="true" className="pointer-events-none absolute right-0 top-0 h-full w-1/2 opacity-20" viewBox="0 0 400 180" preserveAspectRatio="xMaxYMid slice"><g fill="none" stroke="#72e9a4"><circle cx="350" cy="90" r="65"/><circle cx="350" cy="90" r="95"/><circle cx="350" cy="90" r="125"/><circle cx="350" cy="90" r="155"/></g></svg>
 <div className="relative flex flex-wrap items-start justify-between gap-4"><div><div className="mb-3 flex items-center gap-2 text-xs font-medium tracking-wide text-emerald-200"><span className="size-2 rounded-full bg-emerald-400"/> ORDERA WORKSPACE</div><h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Make today count.</h2><p className="mt-2 max-w-md text-sm text-emerald-100/75">{q.isError?"Your workspace could not refresh.":q.isPending?"Preparing your business overview…":tasks.length? "Focus on what needs your attention, one action at a time.":"Everything in your action center is up to date."}</p></div><button type="button" onClick={()=>q.refetch()} disabled={q.isFetching} aria-label="Refresh action center" className="flex items-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-xs font-medium hover:bg-white/10 disabled:opacity-50"><RefreshCw className={"size-4 "+(q.isFetching?"motion-safe:animate-spin":"")}/>Refresh</button></div>
 {!q.isPending&&!q.isError&&<div className="relative mt-6 flex flex-wrap items-end gap-7"><div><p className="text-4xl font-semibold tabular-nums tracking-tight">{tasks.length}</p><p className="mt-1 text-xs text-emerald-100/75">Areas to review</p></div><div className="border-l border-white/20 pl-7"><p className="text-4xl font-semibold tabular-nums tracking-tight">{total}</p><p className="mt-1 text-xs text-emerald-100/75">Open task entries</p></div></div>}
 </header>
 {q.isPending?<div className="grid gap-3 p-5 sm:grid-cols-2 motion-safe:animate-pulse">{[1,2,3,4].map(i=><div key={i} className="h-24 rounded-xl bg-muted"/>)}</div>:q.isError?<div className="p-6 text-sm text-muted-foreground">Unable to refresh business tasks. Please try again.</div>:tasks.length===0?<div className="flex items-center gap-4 p-7"><CheckCircle2 className="size-9 text-emerald-600"/><div><p className="font-semibold">You're all caught up</p><p className="text-sm text-muted-foreground">No outstanding tasks in the monitored categories.</p></div></div>:<div className="p-4 sm:p-6">
 <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div role="group" aria-label="Filter tasks" className="flex flex-wrap gap-1 rounded-xl bg-muted/60 p-1">{groups.map(g=><button type="button" key={g} aria-pressed={filter===g} onClick={()=>setFilter(g)} className={"rounded-lg px-3 py-2 text-xs font-medium transition-colors "+(filter===g?"bg-card text-foreground shadow-sm":"text-muted-foreground hover:text-foreground")}>{g} <span className="ml-1 tabular-nums opacity-70">{g==="All"?tasks.length:tasks.filter(t=>t.priority===g).length}</span></button>)}</div><span className="text-xs text-muted-foreground">Auto refresh · 30 sec</span></div>
 {visible.length===0?<p className="py-8 text-center text-sm text-muted-foreground">No open tasks in this category.</p>:<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{visible.map(task=><Link key={task.key} to={task.to} search={task.search} className="group flex min-h-36 flex-col rounded-xl border bg-background p-4 transition-colors hover:border-primary/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"><div className="flex items-center justify-between"><div className={"grid size-10 place-items-center rounded-xl "+tones[task.priority]}><task.icon className="size-5"/></div><span className="text-3xl font-semibold tracking-tight tabular-nums">{task.n}</span></div><p className="mt-3 text-sm font-semibold">{task.title}</p><p className="mt-1 flex-1 text-xs leading-relaxed text-muted-foreground">{task.desc}</p><div className="mt-4 flex items-center justify-between text-xs font-medium text-primary"><span>Open workspace</span><ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"/></div></Link>)}</div>}
 </div>}
 </section>;
}
