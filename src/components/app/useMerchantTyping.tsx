import { useEffect,useRef,useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { RealtimeChannel } from "@supabase/supabase-js";
export function useMerchantTyping(thread:string,enabled:boolean,role:"admin"|"merchant"){
 const [typing,setTyping]=useState(false),[connected,setConnected]=useState(false);
 const channel=useRef<RealtimeChannel|null>(null),last=useRef(0),timer=useRef<ReturnType<typeof setTimeout>|null>(null),local=useRef<ReturnType<typeof setTimeout>|null>(null),ready=useRef(false);
 const stop=()=>{if(local.current)clearTimeout(local.current);last.current=0;if(ready.current)void channel.current?.send({type:"broadcast",event:"typing",payload:{role,active:false}});};
 const notify=(value:string)=>{if(!value.trim()){stop();return;}if(!ready.current)return;if(Date.now()-last.current>900){last.current=Date.now();void channel.current?.send({type:"broadcast",event:"typing",payload:{role,active:true}});}if(local.current)clearTimeout(local.current);local.current=setTimeout(stop,3000);};
 useEffect(()=>{setTyping(false);setConnected(false);ready.current=false;if(!thread||!enabled)return;let alive=true;const c=supabase.channel("mc-typing:"+thread,{config:{private:true,broadcast:{self:false}}});channel.current=c;c.on("broadcast",{event:"typing"},({payload})=>{if(!alive||payload?.role===role)return;if(timer.current)clearTimeout(timer.current);setTyping(payload?.active===true);if(payload?.active===true)timer.current=setTimeout(()=>setTyping(false),3500);}).subscribe(status=>{if(!alive)return;ready.current=status==="SUBSCRIBED";setConnected(ready.current);if(!ready.current)setTyping(false);});return()=>{alive=false;stop();ready.current=false;channel.current=null;if(timer.current)clearTimeout(timer.current);if(local.current)clearTimeout(local.current);void supabase.removeChannel(c);};},[thread,enabled,role]);
 return {typing,connected,notify,stop};
}
export function TypingDots({label}:{label:string}){return <div role="status" className="flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground"><span className="flex gap-1" aria-hidden="true">{[0,1,2].map(i=><span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-current" style={{animationDelay:i*150+"ms"}}/>)}</span>{label}</div>;}
