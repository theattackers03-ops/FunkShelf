import { useCallback, useEffect, useRef, useState, type FormEvent, type ChangeEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Search, UserPlus, Check, X, MessageCircle, Send, ArrowLeft, Users, ImagePlus, Mic, Square, Paperclip, Eye } from "lucide-react";

type Profile = { user_id:string; username?:string|null; display_name:string|null; bio:string|null; avatar_url:string|null; banner_url?:string|null };
type Friendship = { id:string; requester_id:string; addressee_id:string; status:"pending"|"accepted"|"declined" };
type Message = { id:string; sender_id:string; recipient_id:string; body:string; created_at:string; attachment_path?:string|null; attachment_type?:string|null; attachment_name?:string|null; attachment_url?:string|null };

export default function SocialHub({client,userId,language="ar",onNotice,initialFriendUserId,onInitialFriendOpened,onShowProfile}:{client:SupabaseClient|null;userId:string;language?:"ar"|"en";onNotice:(message:string)=>void;initialFriendUserId?:string|null;onInitialFriendOpened?:()=>void;onShowProfile?:(profile:Profile)=>void}){ const tx=(ar:string,en:string)=>language==="ar"?ar:en;
 const [term,setTerm]=useState("");
 const [results,setResults]=useState<Profile[]>([]);
 const [friends,setFriends]=useState<Profile[]>([]);
 const [requests,setRequests]=useState<Array<Friendship & {profile:Profile|null}>>([]);
 const [selected,setSelected]=useState<Profile|null>(null);
 const [messages,setMessages]=useState<Message[]>([]);
 const [draft,setDraft]=useState("");
 const [busy,setBusy]=useState(false);
 const [uploading,setUploading]=useState(false);
 const [recording,setRecording]=useState(false);
 const imageInput=useRef<HTMLInputElement>(null);
 const fileInput=useRef<HTMLInputElement>(null);
 const recorder=useRef<MediaRecorder|null>(null);
 const audioChunks=useRef<Blob[]>([]);

 const loadSocial=useCallback(async()=>{
  if(!client||!userId)return;
  const {data:rows,error}=await client.from("friendships").select("id,requester_id,addressee_id,status").or(`requester_id.eq.${userId},addressee_id.eq.${userId}`).order("created_at",{ascending:false});
  if(error){onNotice(tx("تعذر تحميل البيانات. حاول مرة أخرى.","Could not load the data. Please try again."));return;}
  const accepted=(rows??[]).filter((r:any)=>r.status==="accepted");
  const pending=(rows??[]).filter((r:any)=>r.status==="pending"&&r.addressee_id===userId);
  const ids=[...new Set([...accepted.map((r:any)=>r.requester_id===userId?r.addressee_id:r.requester_id),...pending.map((r:any)=>r.requester_id)])];
  const {data:profiles}=ids.length?await client.from("user_profiles").select("user_id,username,display_name,bio,avatar_url,banner_url").in("user_id",ids):{data:[] as any[]};
  const map=new Map((profiles??[]).map((p:any)=>[p.user_id,p]));
  setFriends(accepted.map((r:any)=>map.get(r.requester_id===userId?r.addressee_id:r.requester_id)).filter(Boolean) as Profile[]);
  setRequests(pending.map((r:any)=>({...r,profile:map.get(r.requester_id)??null})));
 },[client,userId,onNotice]);

 useEffect(()=>{void loadSocial();if(!client)return;const channel=client.channel("social-"+userId).on("postgres_changes",{event:"*",schema:"public",table:"friendships"},()=>void loadSocial()).subscribe();return()=>{void client.removeChannel(channel);};},[client,userId,loadSocial]);

 async function searchPeople(e:FormEvent){e.preventDefault();if(!client||!term.trim())return;setBusy(true);const query=term.trim().replace(/^@/,"");const escaped=query.replace(/[%_]/g,(ch)=>"\\"+ch);const {data,error}=await client.from("user_profiles").select("user_id,username,display_name,bio,avatar_url").or(`username.ilike.${escaped}%,display_name.ilike.${escaped}%`).neq("user_id",userId).limit(20);setBusy(false);if(error){onNotice(tx("تعذر تحميل البيانات. حاول مرة أخرى.","Could not load the data. Please try again."));return;}setResults(data??[]);}
 async function sendRequest(profile:Profile){if(!client)return;const {error}=await client.from("friendships").insert({requester_id:userId,addressee_id:profile.user_id,status:"pending"});if(error){onNotice(error.code==="23505"?tx("يوجد طلب صداقة سابق بينكما.","A previous friend request already exists between you."):tx("تعذر إرسال طلب الصداقة. حاول مرة أخرى.","Could not send the friend request. Please try again."));return;}onNotice(tx("تم إرسال طلب الصداقة.","Friend request sent."));void client.from("friendships").select("id").eq("requester_id",userId).eq("addressee_id",profile.user_id).eq("status","pending").maybeSingle().then(({data:requestRow,error:requestError})=>{if(requestError||!requestRow?.id)return;void client.functions.invoke("send-push-notification",{body:{kind:"friend_request",friendship_id:requestRow.id}}).then(({error:pushError})=>{if(pushError)console.warn("Friend request push failed",pushError.message);});});setResults(v=>v.filter(x=>x.user_id!==profile.user_id));}
 async function respond(row:Friendship,accept:boolean){if(!client)return;const {error}=await client.from("friendships").update({status:accept?"accepted":"declined",updated_at:new Date().toISOString()}).eq("id",row.id);if(error){onNotice(tx("تعذر تحميل البيانات. حاول مرة أخرى.","Could not load the data. Please try again."));return;}await loadSocial();onNotice(accept?tx("تم قبول طلب الصداقة.","Friend request accepted."):tx("تم رفض طلب الصداقة.","Friend request declined."));}
 const loadMessages=useCallback(async(friend:Profile)=>{
  if(!client)return;
  const {data,error}=await client.from("direct_messages").select("id,sender_id,recipient_id,body,created_at,attachment_path,attachment_type,attachment_name").or(`and(sender_id.eq.${userId},recipient_id.eq.${friend.user_id}),and(sender_id.eq.${friend.user_id},recipient_id.eq.${userId})`).order("created_at",{ascending:true}).limit(200);
  if(error){onNotice(tx("تعذر تحميل البيانات. حاول مرة أخرى.","Could not load the data. Please try again."));return;}
  const hydrated=await Promise.all((data??[]).map(async(m:any)=>{if(!m.attachment_path)return m;const {data:link}=await client.storage.from("chat-attachments").createSignedUrl(m.attachment_path,3600);return {...m,attachment_url:link?.signedUrl??null};}));setMessages(hydrated as Message[]);
  await client.from("direct_messages").update({read_at:new Date().toISOString()}).eq("recipient_id",userId).eq("sender_id",friend.user_id).is("read_at",null);
 },[client,userId,onNotice]);
 useEffect(()=>{if(!client||!selected)return;void loadMessages(selected);const channel=client.channel("chat-"+userId+"-"+selected.user_id).on("postgres_changes",{event:"INSERT",schema:"public",table:"direct_messages"},async(payload:any)=>{const row=payload.new as Message;if(!row||!((row.sender_id===userId&&row.recipient_id===selected.user_id)||(row.sender_id===selected.user_id&&row.recipient_id===userId)))return;let item:Message=row;if(row.attachment_path){const {data:link}=await client.storage.from("chat-attachments").createSignedUrl(row.attachment_path,3600);item={...row,attachment_url:link?.signedUrl??null};}setMessages(prev=>prev.some(m=>m.id===item.id)?prev:[...prev,item].sort((a,b)=>a.created_at.localeCompare(b.created_at)));}).subscribe();return()=>{void client.removeChannel(channel);};},[client,selected,userId,loadMessages]);
 async function sendMessage(e:FormEvent){e.preventDefault();if(!client||!selected||!draft.trim())return;const body=draft.trim();setDraft("");await createMessage(body,null,null,null);}
 async function createMessage(body:string,path:string|null,type:string|null,name:string|null):Promise<boolean>{if(!client||!selected)return false;const friend=selected;const tempId="local-"+Date.now()+"-"+Math.random().toString(36).slice(2);const optimistic:Message={id:tempId,sender_id:userId,recipient_id:friend.user_id,body,created_at:new Date().toISOString(),attachment_path:path,attachment_type:type,attachment_name:name};setMessages(prev=>[...prev,optimistic]);const {data:sent,error}=await client.from("direct_messages").insert({sender_id:userId,recipient_id:friend.user_id,body,attachment_path:path,attachment_type:type,attachment_name:name}).select("id,sender_id,recipient_id,body,created_at,attachment_path,attachment_type,attachment_name").single();if(error||!sent){setMessages(prev=>prev.filter(m=>m.id!==tempId));if(body)setDraft(body);onNotice(tx("تعذر حفظ الرسالة: ","Could not save the message: ")+(error?.message||"Unknown error"));return false;}let saved:Message=sent as Message;if(path){const {data:link,error:linkError}=await client.storage.from("chat-attachments").createSignedUrl(path,3600);if(linkError)console.warn("Attachment link creation failed",linkError.message);saved={...saved,attachment_url:link?.signedUrl??null};}setMessages(prev=>prev.map(m=>m.id===tempId?saved:m).filter((m,i,all)=>all.findIndex(x=>x.id===m.id)===i));void client.functions.invoke("send-push-notification",{body:{kind:"messages",message_id:sent.id}}).then(({error:pushError})=>{if(pushError)console.warn("Message push failed",pushError.message);});return true;}
 async function sendAttachment(file:File,type:"image"|"audio"|"file"){if(!client||!selected||uploading)return;if(type==="image"&&!file.type.startsWith("image/")){onNotice(tx("اختر صورة صالحة.","Choose a valid image."));return;}if(type==="audio"&&!file.type.startsWith("audio/")){onNotice(tx("اختر ملفاً صوتياً صالحاً.","Choose a valid audio file."));return;}let uploadFile=file;if(type==="image"&&file.size>700*1024){try{const bitmap=await createImageBitmap(file);const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=canvas.getContext("2d");if(ctx){ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/webp",0.78));if(blob&&blob.size<file.size)uploadFile=new File([blob],file.name.replace(/\.[^.]+$/, "")+".webp",{type:"image/webp"});}bitmap.close();}catch(err){console.warn("Image optimization skipped",err);}}const max=type==="image"?10:15;if(uploadFile.size>max*1024*1024){onNotice(tx("حجم الملف كبير جداً. الحد الأقصى 15 ميغابايت.","File is too large. The maximum size is 15 MB."));return;}setUploading(true);const ext=(uploadFile.name.split(".").pop()||(type==="image"?"jpg":type==="audio"?"webm":"bin")).replace(/[^a-z0-9]/gi,"").slice(0,8)||"bin";const path=userId+"/"+Date.now()+"-"+Math.random().toString(36).slice(2)+"."+ext;const contentType=(uploadFile.type||"application/octet-stream").split(";")[0].trim().toLowerCase();try{const {error:uploadError}=await client.storage.from("chat-attachments").upload(path,uploadFile,{contentType,upsert:false});if(uploadError){onNotice(tx("تعذر رفع الملف: ","Could not upload the file: ")+uploadError.message);return;}const saved=await createMessage("",path,type,uploadFile.name);if(!saved){const {error:cleanupError}=await client.storage.from("chat-attachments").remove([path]);if(cleanupError)console.warn("Orphan attachment cleanup failed",cleanupError.message);}}catch(error:any){onNotice(tx("تعذر إرسال المرفق: ","Could not send attachment: ")+(error?.message||"Unknown error"));}finally{setUploading(false);}}
 async function onMediaPicked(e:ChangeEvent<HTMLInputElement>,type:"image"|"audio"|"file"){const file=e.target.files?.[0];e.target.value="";if(file)await sendAttachment(file,type);}
 async function toggleRecording(){if(recording){try{recorder.current?.stop();}catch(error){console.warn("Voice recorder stop failed",error);}setRecording(false);return;}if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==="undefined"){onNotice(tx("تسجيل الصوت غير مدعوم في هذا الإصدار من التطبيق أو يحتاج إذن الميكروفون.","Voice recording is not supported in this app build or microphone permission is unavailable."));return;}let stream:MediaStream|null=null;try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});const candidates=["audio/webm;codecs=opus","audio/webm","audio/mp4"];const mime=candidates.find(t=>MediaRecorder.isTypeSupported(t));const rec=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);audioChunks.current=[];rec.ondataavailable=e=>{if(e.data&&e.data.size>0)audioChunks.current.push(e.data);};rec.onerror=e=>{console.error("Voice recorder error",e);onNotice(tx("حدث خطأ أثناء تسجيل الصوت.","An error occurred while recording audio."));};rec.onstop=()=>{stream?.getTracks().forEach(t=>t.stop());setRecording(false);const blob=new Blob(audioChunks.current,{type:rec.mimeType||"audio/webm"});if(blob.size){const ext=blob.type.includes("mp4")?"m4a":"webm";void sendAttachment(new File([blob],"voice-"+Date.now()+"."+ext,{type:blob.type}),"audio");}else onNotice(tx("لم يتم تسجيل صوت. حاول مرة أخرى.","No audio was recorded. Please try again."));};recorder.current=rec;rec.start(250);setRecording(true);}catch(error:any){stream?.getTracks().forEach(t=>t.stop());console.warn("Microphone permission failed",error);onNotice(tx("تعذر تشغيل الميكروفون: ","Could not start the microphone: ")+(error?.message||"Check microphone permission."));}}

 useEffect(()=>{if(!client||!userId||!initialFriendUserId)return;let active=true;void client.from("user_profiles").select("user_id,username,display_name,bio,avatar_url,banner_url").eq("user_id",initialFriendUserId).maybeSingle().then(({data})=>{if(active&&data){setSelected(data as Profile);onInitialFriendOpened?.();}});return()=>{active=false;};},[client,userId,initialFriendUserId,onInitialFriendOpened]);
 const display=(p:Profile|null)=>p?.display_name?.trim()||tx("عضو FunkShelf","FunkShelf member");
 return <div className="social-hub">
  {selected?<section className="ig-chat">
    <header className="ig-chat-header">
      <button className="ig-back" onClick={()=>setSelected(null)} aria-label={tx("العودة","Back")}><ArrowLeft size={21}/></button>
      <button className="ig-chat-person" onClick={()=>onShowProfile?.(selected)}>
       <span className="ig-avatar">{selected.avatar_url?<img src={selected.avatar_url} alt=""/>:<Users size={20}/>}<i/></span>
       <span><b>{display(selected)}</b><small>@{selected.username||"user"}</small></span>
      </button>
      <div className="ig-header-actions"><button type="button" title={tx("معلومات الملف الشخصي","Profile information")} onClick={()=>onShowProfile?.(selected)}><Eye size={20}/></button></div>
    </header>
    <div className="ig-chat-scroll">
      <div className="ig-profile-intro">
       <span className="ig-large-avatar">{selected.avatar_url?<img src={selected.avatar_url} alt=""/>:<Users size={34}/>}</span>
       <b>{display(selected)}</b><small>@{selected.username||"user"} · FunkShelf</small>
       <button type="button" onClick={()=>onShowProfile?.(selected)}>{tx("عرض الملف الشخصي","View profile")}</button>
      </div>
      <div className="ig-message-list">{messages.map(m=><div key={m.id} className={"ig-message-row "+(m.sender_id===userId?"outgoing":"incoming")}><div className="ig-message-bubble">
       {m.body&&<p>{m.body}</p>}
       {m.attachment_url&&m.attachment_type==="image"&&<a href={m.attachment_url} target="_blank" rel="noreferrer"><img className="chat-attachment-image" src={m.attachment_url} alt={m.attachment_name||tx("صورة","Image")}/></a>}
       {m.attachment_url&&m.attachment_type==="audio"&&<audio className="chat-attachment-audio" controls preload="metadata" src={m.attachment_url}/>}
       {m.attachment_url&&m.attachment_type==="file"&&<a className="chat-attachment-file" href={m.attachment_url} target="_blank" rel="noreferrer" download={m.attachment_name||undefined}><Paperclip size={15}/> {m.attachment_name||tx("تنزيل الملف","Download file")}</a>}
       {m.attachment_path&&!m.attachment_url&&<small>{tx("المرفق غير متاح حالياً.","Attachment is not currently available.")}</small>}
       <small className="ig-message-time">{new Date(m.created_at).toLocaleTimeString(language==="ar"?"ar":"en",{hour:"2-digit",minute:"2-digit"})}</small>
      </div></div>)}{messages.length===0&&<p className="ig-empty">{tx("هذه بداية محادثتكما. أرسل رسالة!","This is the beginning of your conversation. Say hello!")}</p>}</div>
    </div>
    <form className="ig-compose" onSubmit={sendMessage}>
      <input ref={imageInput} hidden type="file" accept="image/*" onChange={e=>void onMediaPicked(e,"image")}/>
      <input ref={fileInput} hidden type="file" accept="*/*" onChange={e=>void onMediaPicked(e,"file")}/>
      <button type="button" title={tx("إرسال صورة","Send photo")} onClick={()=>imageInput.current?.click()} disabled={uploading}><ImagePlus size={21}/></button>
      <button type="button" title={tx("إرفاق ملف","Attach file")} onClick={()=>fileInput.current?.click()} disabled={uploading}><Paperclip size={20}/></button>
      <button type="button" className={recording?"is-recording":""} title={recording?tx("إيقاف التسجيل","Stop recording"):tx("تسجيل صوت","Record voice")} onClick={()=>void toggleRecording()} disabled={uploading}>{recording?<Square size={19}/>:<Mic size={20}/>}</button>
      <div className="ig-input-wrap"><input value={draft} onChange={e=>setDraft(e.target.value)} maxLength={4000} placeholder={uploading?tx("جارٍ الرفع...","Uploading..."):tx("اكتب رسالة...","Message...")}/><button type="submit" disabled={uploading||!draft.trim()} aria-label={tx("إرسال","Send")}><Send size={20}/></button></div>
    </form>
   </section>:<>
   <h2><Users size={21}/> {tx("الأصدقاء والمحادثات","Friends & chats")}</h2>
   <form className="friend-search" onSubmit={searchPeople}><input value={term} onChange={e=>setTerm(e.target.value)} placeholder={tx("اكتب بداية الاسم أو اسم المستخدم للبحث...","Type the beginning of a name or username...")} required/><button className="primary-btn" disabled={busy}><Search size={17}/> {tx("بحث","Search")}</button></form>
   {results.length>0&&<><h3>{tx("نتائج البحث","Search results")}</h3><div className="social-list">{results.map(p=><div className="social-person" key={p.user_id}><img src={p.avatar_url||""} alt="" onError={e=>{e.currentTarget.style.visibility="hidden";}}/><div><b>{display(p)}</b><small>@{p.username}</small><small>{p.bio||tx("مستخدم FunkShelf","FunkShelf user")}</small></div><button className="secondary-btn" onClick={()=>sendRequest(p)}><UserPlus size={16}/> {tx("إضافة","Add")}</button></div>)}</div></>}
   <h3>{tx("طلبات الصداقة","Friend requests")} ({requests.length})</h3><div className="social-list">{requests.map(r=><div className="social-person" key={r.id}><img src={r.profile?.avatar_url||""} alt=""/><div><b>{display(r.profile)}</b><small>{tx("يريد إضافتك صديقاً","Wants to add you as a friend")}</small></div><button className="secondary-btn" onClick={()=>respond(r,true)}><Check size={16}/></button><button className="secondary-btn" onClick={()=>respond(r,false)}><X size={16}/></button></div>)}{requests.length===0&&<small>{tx("لا توجد طلبات جديدة.","No new requests.")}</small>}</div>
   <h3>{tx("أصدقائي","My friends")} ({friends.length})</h3><div className="social-list">{friends.map(p=><div className="social-person" key={p.user_id}><img src={p.avatar_url||""} alt=""/><div><b>{display(p)}</b><small>{p.bio||tx("عضو FunkShelf","FunkShelf member")}</small></div><button className="secondary-btn" title={tx("عرض الملف الشخصي","Show profile")} onClick={()=>onShowProfile?.(p)}><Eye size={16}/> {tx("عرض الملف","Show Profile")}</button><button className="primary-btn" title={tx("فتح المحادثة","Open chat")} onClick={()=>setSelected(p)}><MessageCircle size={16}/> {tx("محادثة","Chat")}</button></div>)}{friends.length===0&&<small>{tx("ابحث عن أصدقائك وأرسل طلبات صداقة لتبدأ المحادثات.","Find friends and send requests to start chatting.")}</small>}</div>
  </>}
 </div>;
}
