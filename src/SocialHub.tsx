import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Search, UserPlus, Check, X, MessageCircle, Send, ArrowLeft, Users } from "lucide-react";

type Profile = { user_id:string; display_name:string|null; bio:string|null; avatar_url:string|null };
type Friendship = { id:string; requester_id:string; addressee_id:string; status:"pending"|"accepted"|"declined" };
type Message = { id:string; sender_id:string; recipient_id:string; body:string; created_at:string };

export default function SocialHub({client,userId,language="ar",onNotice,initialFriendUserId,onInitialFriendOpened}:{client:SupabaseClient|null;userId:string;language?:"ar"|"en";onNotice:(message:string)=>void;initialFriendUserId?:string|null;onInitialFriendOpened?:()=>void}){ const tx=(ar:string,en:string)=>language==="ar"?ar:en;
 const [term,setTerm]=useState("");
 const [results,setResults]=useState<Profile[]>([]);
 const [friends,setFriends]=useState<Profile[]>([]);
 const [requests,setRequests]=useState<Array<Friendship & {profile:Profile|null}>>([]);
 const [selected,setSelected]=useState<Profile|null>(null);
 const [messages,setMessages]=useState<Message[]>([]);
 const [draft,setDraft]=useState("");
 const [busy,setBusy]=useState(false);

 const loadSocial=useCallback(async()=>{
  if(!client||!userId)return;
  const {data:rows,error}=await client.from("friendships").select("id,requester_id,addressee_id,status").or(`requester_id.eq.${userId},addressee_id.eq.${userId}`).order("created_at",{ascending:false});
  if(error){onNotice(tx("تعذر تحميل البيانات. حاول مرة أخرى.","Could not load the data. Please try again."));return;}
  const accepted=(rows??[]).filter((r:any)=>r.status==="accepted");
  const pending=(rows??[]).filter((r:any)=>r.status==="pending"&&r.addressee_id===userId);
  const ids=[...new Set([...accepted.map((r:any)=>r.requester_id===userId?r.addressee_id:r.requester_id),...pending.map((r:any)=>r.requester_id)])];
  const {data:profiles}=ids.length?await client.from("user_profiles").select("user_id,display_name,bio,avatar_url").in("user_id",ids):{data:[] as any[]};
  const map=new Map((profiles??[]).map((p:any)=>[p.user_id,p]));
  setFriends(accepted.map((r:any)=>map.get(r.requester_id===userId?r.addressee_id:r.requester_id)).filter(Boolean) as Profile[]);
  setRequests(pending.map((r:any)=>({...r,profile:map.get(r.requester_id)??null})));
 },[client,userId,onNotice]);

 useEffect(()=>{void loadSocial();if(!client)return;const channel=client.channel("social-"+userId).on("postgres_changes",{event:"*",schema:"public",table:"friendships"},()=>void loadSocial()).subscribe();return()=>{void client.removeChannel(channel);};},[client,userId,loadSocial]);

 async function searchPeople(e:FormEvent){e.preventDefault();if(!client||!term.trim())return;setBusy(true);const {data,error}=await client.from("user_profiles").select("user_id,display_name,bio,avatar_url").ilike("display_name","%"+term.trim().replace(/[%_]/g,"\\$&")+"%").neq("user_id",userId).limit(20);setBusy(false);if(error){onNotice(tx("تعذر تحميل البيانات. حاول مرة أخرى.","Could not load the data. Please try again."));return;}setResults(data??[]);}
 async function sendRequest(profile:Profile){if(!client)return;const {error}=await client.from("friendships").insert({requester_id:userId,addressee_id:profile.user_id,status:"pending"});if(error){onNotice(error.code==="23505"?tx("يوجد طلب صداقة سابق بينكما.","A previous friend request already exists between you."):tx("تعذر إرسال طلب الصداقة. حاول مرة أخرى.","Could not send the friend request. Please try again."));return;}onNotice(tx("تم إرسال طلب الصداقة.","Friend request sent."));setResults(v=>v.filter(x=>x.user_id!==profile.user_id));}
 async function respond(row:Friendship,accept:boolean){if(!client)return;const {error}=await client.from("friendships").update({status:accept?"accepted":"declined",updated_at:new Date().toISOString()}).eq("id",row.id);if(error){onNotice(tx("تعذر تحميل البيانات. حاول مرة أخرى.","Could not load the data. Please try again."));return;}await loadSocial();onNotice(accept?tx("تم قبول طلب الصداقة.","Friend request accepted."):tx("تم رفض طلب الصداقة.","Friend request declined."));}
 const loadMessages=useCallback(async(friend:Profile)=>{
  if(!client)return;
  const {data,error}=await client.from("direct_messages").select("id,sender_id,recipient_id,body,created_at").or(`and(sender_id.eq.${userId},recipient_id.eq.${friend.user_id}),and(sender_id.eq.${friend.user_id},recipient_id.eq.${userId})`).order("created_at",{ascending:true}).limit(200);
  if(error){onNotice(tx("تعذر تحميل البيانات. حاول مرة أخرى.","Could not load the data. Please try again."));return;}setMessages(data??[]);
  await client.from("direct_messages").update({read_at:new Date().toISOString()}).eq("recipient_id",userId).eq("sender_id",friend.user_id).is("read_at",null);
 },[client,userId,onNotice]);
 useEffect(()=>{if(!client||!selected)return;void loadMessages(selected);const channel=client.channel("chat-"+userId+"-"+selected.user_id).on("postgres_changes",{event:"*",schema:"public",table:"direct_messages"},()=>void loadMessages(selected)).subscribe();return()=>{void client.removeChannel(channel);};},[client,selected,userId,loadMessages]);
 async function sendMessage(e:FormEvent){e.preventDefault();if(!client||!selected||!draft.trim())return;const body=draft.trim();setDraft("");const {error}=await client.from("direct_messages").insert({sender_id:userId,recipient_id:selected.user_id,body});if(error){setDraft(body);onNotice(tx("تعذر إرسال الرسالة. تحقق من اتصالك وحاول مجدداً.","Could not send the message. Check your connection and try again."));return;}const {data:sent}=await client.from("direct_messages").select("id").eq("sender_id",userId).eq("recipient_id",selected.user_id).order("created_at",{ascending:false}).limit(1).maybeSingle();if(sent?.id){const {error:pushError}=await client.functions.invoke("send-push-notification",{body:{kind:"messages",message_id:sent.id}});if(pushError)console.warn("Message push failed",pushError.message);}await loadMessages(selected);}
 useEffect(()=>{if(!client||!userId||!initialFriendUserId)return;let active=true;void client.from("user_profiles").select("user_id,display_name,bio,avatar_url").eq("user_id",initialFriendUserId).maybeSingle().then(({data})=>{if(active&&data){setSelected(data as Profile);onInitialFriendOpened?.();}});return()=>{active=false;};},[client,userId,initialFriendUserId,onInitialFriendOpened]);
 const display=(p:Profile|null)=>p?.display_name?.trim()||tx(tx("عضو FunkShelf","FunkShelf member"),"FunkShelf member");
 return <div className="social-hub">
  {selected?<><button className="secondary-btn" onClick={()=>setSelected(null)}><ArrowLeft size={16}/>{tx("العودة للأصدقاء","Back to friends")}</button><h2><MessageCircle size={20}/> {tx("محادثة مع","Chat with")} {display(selected)}</h2><div className="chat-messages">{messages.map(m=><div key={m.id} className={"chat-bubble "+(m.sender_id===userId?"mine":"theirs")}><p>{m.body}</p><small>{new Date(m.created_at).toLocaleString()}</small></div>)}{messages.length===0&&<p className="empty">{tx(tx("ابدأ المحادثة برسالة ترسلها لصديقك.","Start the conversation by sending your friend a message."),"Start the conversation by sending your friend a message.")}</p>}</div><form className="chat-compose" onSubmit={sendMessage}><input value={draft} onChange={e=>setDraft(e.target.value)} maxLength={4000} placeholder={tx(tx("اكتب رسالتك...","Write a message..."),"Write a message...")} required/><button className="primary-btn" disabled={!draft.trim()}><Send size={17}/></button></form></>:<>
   <h2><Users size={21}/> {tx("الأصدقاء والمحادثات","Friends & chats")}</h2>
   <form className="friend-search" onSubmit={searchPeople}><input value={term} onChange={e=>setTerm(e.target.value)} placeholder={tx("ابحث عن صديق بالاسم الظاهر...","Search friends by display name...")} required/><button className="primary-btn" disabled={busy}><Search size={17}/> {tx("بحث","Search")}</button></form>
   {results.length>0&&<><h3>{tx("نتائج البحث","Search results")}</h3><div className="social-list">{results.map(p=><div className="social-person" key={p.user_id}><img src={p.avatar_url||""} alt="" onError={e=>{e.currentTarget.style.visibility="hidden";}}/><div><b>{display(p)}</b><small>{p.bio||tx(tx("مستخدم FunkShelf","FunkShelf user"),"FunkShelf user")}</small></div><button className="secondary-btn" onClick={()=>sendRequest(p)}><UserPlus size={16}/> {tx("إضافة","Add")}</button></div>)}</div></>}
   <h3>{tx("طلبات الصداقة","Friend requests")} ({requests.length})</h3><div className="social-list">{requests.map(r=><div className="social-person" key={r.id}><img src={r.profile?.avatar_url||""} alt=""/><div><b>{display(r.profile)}</b><small>{tx(tx("يريد إضافتك صديقاً","Wants to add you as a friend"),"Wants to add you as a friend")}</small></div><button className="secondary-btn" onClick={()=>respond(r,true)}><Check size={16}/></button><button className="secondary-btn" onClick={()=>respond(r,false)}><X size={16}/></button></div>)}{requests.length===0&&<small>{tx(tx("لا توجد طلبات جديدة.","No new requests."),"No new requests.")}</small>}</div>
   <h3>{tx("أصدقائي","My friends")} ({friends.length})</h3><div className="social-list">{friends.map(p=><div className="social-person" key={p.user_id}><img src={p.avatar_url||""} alt=""/><div><b>{display(p)}</b><small>{p.bio||tx(tx("عضو FunkShelf","FunkShelf member"),"FunkShelf member")}</small></div><button className="primary-btn" onClick={()=>setSelected(p)}><MessageCircle size={16}/> {tx("مراسلة","Message")}</button></div>)}{friends.length===0&&<small>{tx(tx("ابحث عن أصدقائك وأرسل طلبات صداقة لتبدأ المحادثات.","Find friends and send requests to start chatting."),"Find friends and send requests to start chatting.")}</small>}</div>
  </>}
 </div>;
}
