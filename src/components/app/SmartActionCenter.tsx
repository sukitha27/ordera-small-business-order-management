import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ArrowUpRight, Inbox, FileText, Package, Truck, Wallet, AlertTriangle, CheckCircle2, RefreshCw, ListChecks, ShoppingBag } from "lucide-react";

export function SmartActionCenter({businessId}:{businessId:string}) {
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
 return <section className="mb-6 overflow-hidden rounded-2xl border bg-card">
 <header className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-5 sm:px-6"><div className="flex items-center gap-3"><div className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><ListChecks className="size-6"/></div><div><h2 className="text-lg font-semibold tracking-tight">Action center</h2><p className="text-xs text-muted-foreground">Your next steps, all in one place.</p></div></div><button type="button" onClick={()=>q.refetch()} disabled={q.isFetching} className="flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium"><RefreshCw className={"size-3.5 "+(q.isFetching?"motion-safe:animate-spin":"")}/>Refresh</button></header>
 {q.isPending?<div className="p-6 space-y-3 motion-safe:animate-pulse">{[1,2,3].map(i=><div key={i} className="h-12 rounded-lg bg-muted"/>)}</div>:q.isError?<div className="p-6 text-sm text-muted-foreground">Unable to refresh business tasks. Please try again.</div>:tasks.length===0?<div className="flex items-center gap-4 p-6"><CheckCircle2 className="size-8 text-emerald-600"/><div><p className="font-semibold">You're all caught up</p><p className="text-sm text-muted-foreground">No outstanding tasks in the monitored categories.</p></div></div>:<><div className="flex flex-wrap items-center gap-3 px-5 py-3 bg-muted/30 text-xs sm:px-6"><span className="font-semibold">{tasks.length} areas need attention</span><span className="text-muted-foreground">Updates every 30 seconds</span></div><div className="divide-y">{tasks.map(task=><Link key={task.key} to={task.to} search={task.search} className="group flex items-center gap-3 px-5 py-4 transition-colors hover:bg-muted/40 sm:px-6"><div className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted"><task.icon className="size-5 text-muted-foreground"/></div><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{task.title}</p><p className="mt-0.5 text-xs text-muted-foreground">{task.desc}</p></div><span className="hidden text-xs text-muted-foreground sm:block">{task.priority}</span><span className="min-w-8 text-right text-lg font-bold tabular-nums">{task.n}</span><ArrowUpRight className="size-4 text-muted-foreground group-hover:text-primary"/></Link>)}</div></>}
 </section>;
}
