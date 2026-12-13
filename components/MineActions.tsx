"use client";
import {useRouter} from "next/navigation";
import {useState} from "react";
import {DONATIONS} from "@/lib/donations";
import {DEFAULT_WORDS,type Words} from "@/lib/words";
import {confetti} from "@/lib/confetti";
import {MIN_GIFTS,underMinimum} from "@/lib/doneShopping";

export default function MineActions({token,childId,status,bought,total,words}:{words?:Words;token:string;childId:string;status:string;bought:number;total:number}){
  const w=words??DEFAULT_WORDS;const router=useRouter();const [err,setErr]=useState(""),[busy,setBusy]=useState(false),[ask,setAsk]=useState(false),[thanks,setThanks]=useState(false);
  async function complete(){setBusy(true);setErr("");try{const r=await fetch("/api/mine",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({token,childId,action:"bought"})});if(r.ok){setAsk(false);setThanks(true);confetti(220);router.refresh()}else setErr((await r.json().catch(()=>({}))).error||"That didn't save. Please try again.")}catch{setErr("Could not connect. Try again.")}finally{setBusy(false)}}
  if(status!=="claimed"&&status!=="purchased")return null;
  const low=underMinimum(bought),left=Math.max(0,total-bought);
  return <div>{thanks&&<p className="thanks" role="status" style={{textAlign:"center",fontWeight:600,color:"var(--pine)"}}>Thank you! {w.original?"Your angel":`Your ${w.childLc}`} is going to feel so loved.</p>}<div className="acts" style={{justifyContent:"center"}}>{status==="claimed"?<button className="btn sm green" disabled={busy||ask} onClick={()=>setAsk(true)}>Done shopping</button>:<span className="pill available">Shopping complete</span>}<a className="btn sm ghost" href={`mailto:${DONATIONS.organizerEmail}?subject=${w.original?"Gift%20%26%20Glam%20sponsorship":`Question%20about%20my%20${w.childLc}`}`}>Contact the Organizer</a></div>
  {ask&&status==="claimed"&&<div className="done-confirm" role="alertdialog" aria-labelledby={`dc-${childId}`}><h4 id={`dc-${childId}`}>Finished shopping for this {w.childLc}?</h4>
    <p>You’ve checked off <b>{bought} of {total}</b> gifts.{left>0?` The other ${left} will be handled by our team, and they won’t show as yours to buy.`:" Everything on the list is covered."}</p>
    {low&&<p className="done-nudge">{w.original?"Sponsoring an angel means providing their Christmas":`Choosing ${w.aChild.toLowerCase()} means providing their gifts`}, so we ask for a minimum of {MIN_GIFTS}–4 gifts. If you can pick up a few more, you can keep shopping and check them off.</p>}
    <div className="acts" style={{justifyContent:"center"}}><button className="btn sm ghost" disabled={busy} onClick={()=>setAsk(false)}>{low?"Keep shopping":"Not yet"}</button><button className="btn sm green" disabled={busy} onClick={complete}>{busy?"Saving…":low?"Finish anyway":"Yes, I’m done"}</button></div></div>}
  <p className="muted" style={{fontSize:".8rem",marginTop:8}}>Done shopping keeps unchecked items outstanding. Contact the organizer if your {w.original?"sponsorship ":""}plans change.</p>{err&&<p className="err" role="alert">{err}</p>}</div>;
}
