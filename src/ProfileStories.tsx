import { useCallback, useEffect, useState } from "react";
import { Plus, X, ChevronLeft, ChevronRight, Clock3, BookmarkPlus, Trash2 } from "lucide-react";

type Story = { id:string; user_id:string; media_path:string; media_type:"image"|"video"; caption:string; created_at:string; expires_at:string };
type Highlight = { id:string; user_id:string; title:string; cover_url:string|null; sort_order:number };
type HighlightItem = { id:string; highlight_id:string; media_path:string; media_type:"image"|"video"; caption:string; created_at:string };

export default function ProfileStories({client,userId,profileId,language}:{client:any;userId?:string;profileId:string;language:"ar"|"en"}){
 const ar=language==="ar"; const own=!!userId&&userId===profileId;
 const [stories,setStories]=useState<Story[]>([]); const [highlights,setHighlights]=useState<Highlight[]>([]);
 const [items,setItems]=useState<HighlightItem[]>([]); const [busy,setBusy]=useState(false);
 const [viewer,setViewer]=useState<{kind:"story"|"highlight";id:string;index:number}|null>(null);
 const [draftTitle,setDraftTitle]=useState(""); const [showCreate,setShowCreate]=useState(false);
 const tx=(a:string,e:string)=>ar?a:e;
 const load=useCallback(async()=>{
  const now=new Date().toISOString();
  const [{data:st,error:storyError},{data:hi,error:highlightError}]=await Promise.all([
   client.from("profile_stories").select("*").eq("user_id",profileId).gt("expires_at",now).order("created_at",{ascending:true}),
   client.from("profile_highlights").select("*").eq("user_id",profileId).order("sort_order").order("created_at")
  ]);
  if(storyError)throw storyError;if(highlightError)throw highlightError;
  setStories(st||[]);setHighlights(hi||[]);
  if(hi?.length){const {data,error}=await client.from("profile_highlight_items").select("*").eq("user_id",profileId).in("highlight_id",hi.map((x:any)=>x.id)).order("created_at");if(error)throw error;setItems(data||[]);}else setItems([]);
 },[client,profileId]);
 useEffect(()=>{void load().catch((e:any)=>alert(tx("تعذر تحميل القصص: ","Could not load stories: ")+(e?.message||"")));},[load]);
 const publicUrl=(path:string)=>client.storage.from("profile-stories").getPublicUrl(path).data.publicUrl;
 async function upload(file:File,caption:string,highlightId?:string){
  if(!own)return;
  if(file.size>30*1024*1024){alert(tx("الحد الأقصى 30 ميغابايت.","Maximum file size is 30 MB."));return;}
  const video=file.type.startsWith("video/");if(!video&&!file.type.startsWith("image/")){alert(tx("اختر صورة أو فيديو.","Choose an image or video."));return;}
  setBusy(true);
  let uploadedPath:string|null=null;
  try{
   const path=profileId+"/stories/"+crypto.randomUUID()+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"_");
   const {error:upErr}=await client.storage.from("profile-stories").upload(path,file,{contentType:file.type,upsert:false});if(upErr)throw upErr;
   uploadedPath=path;
   const media_type=video?"video":"image";
   if(highlightId){
    const {error}=await client.from("profile_highlight_items").insert({highlight_id:highlightId,user_id:profileId,media_path:path,media_type,caption});if(error)throw error;
   }else{
    const {error}=await client.from("profile_stories").insert({user_id:profileId,media_path:path,media_type,caption});if(error)throw error;
   }
   await load();
  }catch(e:any){
   // A later refresh can fail after the row was saved; never delete media that is already referenced.
   if(uploadedPath){
    const table=highlightId?"profile_highlight_items":"profile_stories";
    const {data:stored,error:lookupError}=await client.from(table).select("id").eq("media_path",uploadedPath).maybeSingle();
    if(lookupError)console.warn("Could not check whether failed story upload was saved",lookupError.message);
    else if(!stored){const {error:cleanupError}=await client.storage.from("profile-stories").remove([uploadedPath]);if(cleanupError)console.warn("Could not clean up failed story upload",cleanupError.message);}
   }
   alert(tx("تعذر رفع القصة: ","Could not upload story: ")+(e?.message||""));
  }finally{setBusy(false);}
 }
 async function createHighlight(){
  if(!own||!draftTitle.trim())return;setBusy(true);
  try{const {data,error}=await client.from("profile_highlights").insert({user_id:profileId,title:draftTitle.trim(),sort_order:highlights.length}).select("*").single();if(error)throw error;if(!data)throw new Error("Highlight was not returned");setHighlights(v=>[...v,data]);setDraftTitle("");setShowCreate(false);}catch(error:any){alert(tx("تعذر إنشاء الألبوم: ","Could not create highlight: ")+(error?.message||""));}finally{setBusy(false);}
 }
 async function addStoryToHighlight(story:Story,highlightId:string){
  if(!own||busy)return;
  setBusy(true);
  let savedPath:string|undefined;
  try{
   // Keep a separate permanent copy so the 24-hour story can expire without breaking the Highlight.
   const {data:blob,error:downloadError}=await client.storage.from("profile-stories").download(story.media_path);
   if(downloadError)throw downloadError;
   if(!blob)throw new Error("Story media could not be downloaded");
   const fileName=story.media_path.split("/").pop()||"story-media";
   savedPath=profileId+"/highlights/"+crypto.randomUUID()+"-"+fileName;
   const {error:uploadError}=await client.storage.from("profile-stories").upload(savedPath,blob,{contentType:blob.type||(story.media_type==="video"?"video/mp4":"image/jpeg"),upsert:false});
   if(uploadError)throw uploadError;
   const {error}=await client.from("profile_highlight_items").insert({highlight_id:highlightId,user_id:profileId,media_path:savedPath,media_type:story.media_type,caption:story.caption});
   if(error)throw error;
   await load();setViewer(null);
  }catch(error:any){
   if(savedPath)await client.storage.from("profile-stories").remove([savedPath]);
   alert(tx("تعذرت إضافة القصة: ","Could not add story: ")+(error?.message||""));
  }finally{setBusy(false);}
 }
 async function deleteStory(story:Story){
  if(!own||busy)return;if(!window.confirm(tx("هل تريد حذف هذه القصة؟","Delete this story?")))return;setBusy(true);try{const {error}=await client.from("profile_stories").delete().eq("id",story.id).eq("user_id",profileId);if(error)throw error;const {error:storageError}=await client.storage.from("profile-stories").remove([story.media_path]);if(storageError)throw storageError;await load();setViewer(null);}catch(error:any){alert(tx("تعذر حذف القصة: ","Could not delete story: ")+(error?.message||""));}finally{setBusy(false);}
 }
 const activeItems=viewer?.kind==="highlight"?items.filter(x=>x.highlight_id===viewer.id):stories;
 const active=viewer?activeItems[viewer.index]:null;
 return <section className="fs-profile-stories">
  <div className="fs-stories-head"><div><b>{tx("القصص","Stories")}</b><small>{tx("تختفي بعد 24 ساعة","Disappear after 24 hours")}</small></div>{own&&<label className="fs-story-add" title={tx("إضافة قصة","Add story")}><Plus size={18}/><input type="file" accept="image/*,video/*" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)void upload(f,"");e.currentTarget.value="";}}/></label>}</div>
  <div className="fs-story-row">
   {own&&<label className="fs-story-own-add"><span><Plus size={22}/></span><small>{tx("قصتك","Your story")}</small><input type="file" accept="image/*,video/*" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)void upload(f,"");e.currentTarget.value="";}}/></label>}
   {stories.map((st,i)=><button type="button" disabled={busy} className="fs-story-thumb" key={st.id} onClick={()=>setViewer({kind:"story",id:st.id,index:i})}><span>{st.media_type==="video"?<span className="fs-story-video">▶</span>:<img src={publicUrl(st.media_path)} alt=""/>}</span><small>{tx("قصة","Story")}</small></button>)}
   {stories.length===0&&!own&&<small className="fs-story-empty">{tx("لا توجد قصص حالية","No active stories")}</small>}
  </div>
  <div className="fs-highlights-head"><b>{tx("الأرشيف المميز","Highlights")}</b>{own&&<button type="button" onClick={()=>setShowCreate(v=>!v)}><Plus size={15}/>{tx("جديد","New")}</button>}</div>
  {showCreate&&<form className="fs-highlight-create" onSubmit={e=>{e.preventDefault();void createHighlight();}}><input value={draftTitle} onChange={e=>setDraftTitle(e.target.value)} maxLength={30} placeholder={tx("اسم الألبوم","Highlight name")} required/><button disabled={busy}>{tx("إنشاء","Create")}</button></form>}
  <div className="fs-highlight-row">{highlights.map(h=>{const first=items.find(x=>x.highlight_id===h.id);return <button type="button" disabled={busy} className="fs-highlight-thumb" key={h.id} onClick={()=>setViewer({kind:"highlight",id:h.id,index:0})}><span>{first?<img src={publicUrl(first.media_path)} alt=""/>:<BookmarkPlus size={23}/>}</span><small>{h.title}</small></button>;})}{highlights.length===0&&<small className="fs-story-empty">{tx("احفظ قصصك المفضلة هنا لتبقى دائماً.","Save favourite stories here to keep them permanently.")}</small>}</div>
  {viewer&&active&&<div className="fs-story-viewer" role="dialog" aria-modal="true"><button type="button" className="fs-story-close" onClick={()=>setViewer(null)}><X/></button><div className="fs-story-progress"><span/></div><div className="fs-story-viewer-media">{active.media_type==="video"?<video src={publicUrl(active.media_path)} controls autoPlay playsInline/>:<img src={publicUrl(active.media_path)} alt="Story"/>}</div>{active.caption&&<p>{active.caption}</p>}<div className="fs-story-viewer-actions">{viewer.index>0&&<button onClick={()=>setViewer({...viewer,index:viewer.index-1})}><ChevronLeft/></button>}{viewer.index<activeItems.length-1&&<button onClick={()=>setViewer({...viewer,index:viewer.index+1})}><ChevronRight/></button>}{own&&viewer.kind==="story"&&highlights.map(h=><button key={h.id} title={tx("إضافة إلى "+h.title,"Add to "+h.title)} onClick={()=>void addStoryToHighlight(active as Story,h.id)}><BookmarkPlus size={17}/>{h.title}</button>)}{own&&viewer.kind==="story"&&<button onClick={()=>void deleteStory(active as Story)}><Trash2 size={17}/>{tx("حذف","Delete")}</button>}</div><small><Clock3 size={13}/> {viewer.kind==="story"?tx("تنتهي بعد 24 ساعة من نشرها","Expires 24 hours after posting"):tx("محفوظة في الأرشيف المميز","Saved in highlights")}</small></div>}
  {busy&&<small className="fs-story-busy">{tx("جارٍ الحفظ...","Saving...")}</small>}
 </section>;
}
