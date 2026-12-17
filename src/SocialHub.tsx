import { useCallback, useEffect, useRef, useState, type FormEvent, type ChangeEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { registerPlugin } from "@capacitor/core";
import { Search, UserPlus, Check, X, MessageCircle, Send, ArrowLeft, Users, ImagePlus, Film, Mic, Square, Paperclip, Eye, Download, Trash2, Camera, Copy, Forward, Zap, SwitchCamera, Video, Aperture, RotateCcw, Sticker } from "lucide-react";

type Profile = { user_id:string; username?:string|null; display_name:string|null; bio:string|null; avatar_url:string|null; banner_url?:string|null };
type Friendship = { id:string; requester_id:string; addressee_id:string; status:"pending"|"accepted"|"declined" };
type MessageReaction = { id:string; message_id:string; user_id:string; emoji:string };
type Message = { id:string; sender_id:string; recipient_id:string; body:string; created_at:string; reply_to_id?:string|null; attachment_path?:string|null; attachment_type?:string|null; attachment_name?:string|null; attachment_url?:string|null; deleted_at?:string|null; view_once?:boolean; viewed_at?:string|null; view_limit?:number; view_count?:number };
type UserSticker = { id:string; user_id:string; storage_path:string; label:string; created_at:string };

type GalleryItem={id:string;name:string;mimeType:string;dateAdded:number;bucket:string;thumbnail?:string};
type NativeGalleryPlugin={getMedia(options:{kind:"image"|"video"}):Promise<{items:GalleryItem[]}>;getMediaFile(options:{id:string;kind:"image"|"video"}):Promise<{base64:string;mimeType:string;name:string}>};
const NativeMediaGallery=registerPlugin<NativeGalleryPlugin>("MediaGallery");
const availableReactionChoices=["❤️","😂","👍","😮","😢","🔥","🥰","😍","😭","👏","🙏","🎉","💯","🤔","😎","🤯","🥳","💀","✨","👀","💙","💜","🫶","😡"];


let stickerSegmenterPromise: Promise<any> | null = null;
async function createAutoCutoutSticker(file:File):Promise<Blob>{
 const {FilesetResolver,ImageSegmenter}=await import("@mediapipe/tasks-vision");
 if(!stickerSegmenterPromise){
  stickerSegmenterPromise=FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm").then((vision:any)=>ImageSegmenter.createFromOptions(vision,{baseOptions:{modelAssetPath:"https://storage.googleapis.com/mediapipe-models/image_segmenter/deeplab_v3/float32/latest/deeplab_v3.tflite",delegate:"CPU"},runningMode:"IMAGE",outputCategoryMask:false,outputConfidenceMasks:true}));
 }
 const segmenter=await stickerSegmenterPromise;
 const bitmap=await createImageBitmap(file);
 const scale=Math.min(1,768/Math.max(bitmap.width,bitmap.height));
 const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
 const ctx=canvas.getContext("2d");if(!ctx){bitmap.close();throw new Error("Canvas unavailable");}
 ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
 const result=segmenter.segment(canvas);
 const masks=result?.confidenceMasks??[];if(masks.length<2)throw new Error("No foreground mask returned");
 const maskWidth=masks[0].width,maskHeight=masks[0].height;
 const dataMasks=masks.slice(1).map((mask:any)=>{const data=new Float32Array(mask.getAsFloat32Array());mask.close();return data;});if(masks[0])masks[0].close();
 const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);let kept=0;
 for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
  const mx=Math.min(maskWidth-1,Math.floor(x*maskWidth/canvas.width));
  const my=Math.min(maskHeight-1,Math.floor(y*maskHeight/canvas.height));
  const mi=my*maskWidth+mx;let confidence=0;
  for(const mask of dataMasks)confidence=Math.max(confidence,mask[mi]??0);
  const alpha=Math.max(0,Math.min(1,(confidence-0.22)/0.48));
  const index=(y*canvas.width+x)*4+3;pixels.data[index]=Math.round(pixels.data[index]*alpha);if(pixels.data[index]>8)kept++;
 }
 if(kept<canvas.width*canvas.height*0.015)throw new Error("Could not detect a clear subject in this image");
 ctx.putImageData(pixels,0,0);
 const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/png"));
 if(!blob)throw new Error("Could not create sticker image");return blob;
}


let stickerVideoSegmenterPromise: Promise<any> | null = null;
async function createAutoCutoutVideoSticker(file:File):Promise<Blob>{
 const {FilesetResolver,ImageSegmenter}=await import("@mediapipe/tasks-vision");
 if(!MediaRecorder.isTypeSupported("video/webm;codecs=vp9"))throw new Error("Transparent animated stickers are not supported by this Android browser yet");
 if(!stickerVideoSegmenterPromise){
  stickerVideoSegmenterPromise=FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm").then((vision:any)=>ImageSegmenter.createFromOptions(vision,{baseOptions:{modelAssetPath:"https://storage.googleapis.com/mediapipe-models/image_segmenter/deeplab_v3/float32/latest/deeplab_v3.tflite",delegate:"CPU"},runningMode:"VIDEO",outputCategoryMask:false,outputConfidenceMasks:true}));
 }
 const segmenter=await stickerVideoSegmenterPromise;
 const video=document.createElement("video");video.muted=true;video.playsInline=true;video.preload="auto";
 const url=URL.createObjectURL(file);video.src=url;
 let stream:MediaStream|null=null;let raf=0;
 try{
  await new Promise<void>((resolve,reject)=>{video.onloadedmetadata=()=>resolve();video.onerror=()=>reject(new Error("Could not read video"));});
  if(!Number.isFinite(video.duration)||video.duration<=0||video.duration>8)throw new Error("Video stickers must be 8 seconds or shorter");
  const scale=Math.min(1,480/Math.max(video.videoWidth,video.videoHeight));
  const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(video.videoWidth*scale));canvas.height=Math.max(1,Math.round(video.videoHeight*scale));
  const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)throw new Error("Canvas unavailable");
  stream=canvas.captureStream(12);
  const recorder=new MediaRecorder(stream,{mimeType:"video/webm;codecs=vp9",videoBitsPerSecond:900000});const chunks:BlobPart[]=[];
  const recorded=new Promise<Blob>((resolve,reject)=>{recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onerror=()=>reject(new Error("Could not encode animated sticker"));recorder.onstop=()=>{const blob=new Blob(chunks,{type:"video/webm"});if(blob.size)resolve(blob);else reject(new Error("Empty animated sticker"));};});
  let frameBusy=false;let lastTimestamp=-1;
  const draw=()=>{
   if(video.paused||video.ended)return;
   if(!frameBusy&&video.readyState>=2){
    frameBusy=true;
    try{
     const timestamp=Math.max(lastTimestamp+1,Math.round(video.currentTime*1000));lastTimestamp=timestamp;
     const result=segmenter.segmentForVideo(video,timestamp);
     ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(video,0,0,canvas.width,canvas.height);
     const masks=result?.confidenceMasks??[];
     if(masks.length>1){
      const width=masks[0].width,height=masks[0].height;
      const data=masks.slice(1).map((mask:any)=>{const values=new Float32Array(mask.getAsFloat32Array());mask.close();return values;});masks[0].close();
      const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
      for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
       const mi=Math.min(height-1,Math.floor(y*height/canvas.height))*width+Math.min(width-1,Math.floor(x*width/canvas.width));
       let confidence=0;for(const mask of data)confidence=Math.max(confidence,mask[mi]??0);
       const index=(y*canvas.width+x)*4+3;pixels.data[index]=Math.round(pixels.data[index]*Math.max(0,Math.min(1,(confidence-0.22)/0.48)));
      }
      ctx.putImageData(pixels,0,0);
     }else{for(const mask of masks)mask.close();}
    }catch(error){console.warn("Video segmentation frame failed",error);}
    finally{frameBusy=false;}
   }
   if(!video.ended&&!video.paused)raf=requestAnimationFrame(draw);
  };
  recorder.start(250);await video.play();draw();
  await new Promise<void>(resolve=>{video.onended=()=>resolve();video.ontimeupdate=()=>{if(video.currentTime>=video.duration-0.04){video.pause();resolve();}};});
  if(recorder.state!=="inactive")recorder.stop();
  return await recorded;
 }finally{cancelAnimationFrame(raf);stream?.getTracks().forEach(track=>track.stop());video.pause();video.removeAttribute("src");video.load();URL.revokeObjectURL(url);}
}

export default function SocialHub({client,userId,language="ar",onNotice,initialFriendUserId,onInitialFriendOpened,onShowProfile,onTokenBalanceChange}:{client:SupabaseClient|null;userId:string;language?:"ar"|"en";onNotice:(message:string)=>void;initialFriendUserId?:string|null;onInitialFriendOpened?:()=>void;onShowProfile?:(profile:Profile)=>void;onTokenBalanceChange?:(balance:number)=>void}){ void onTokenBalanceChange; const tx=(ar:string,en:string)=>language==="ar"?ar:en;
 const [term,setTerm]=useState("");
 const [results,setResults]=useState<Profile[]>([]);
 const [friends,setFriends]=useState<Profile[]>([]);
 const [requests,setRequests]=useState<Array<Friendship & {profile:Profile|null}>>([]);
 const [selected,setSelected]=useState<Profile|null>(null);
 const [messages,setMessages]=useState<Message[]>([]);
 const [replyTo,setReplyTo]=useState<Message|null>(null);
 const swipeStart=useRef<{id:string;x:number;y:number}|null>(null);
 const longPressActivated=useRef(false);
 const lastMessageTap=useRef<{id:string;time:number;x:number;y:number}|null>(null);
 const [messageReactions,setMessageReactions]=useState<MessageReaction[]>([]);
 const [reactionChoices,setReactionChoices]=useState<string[]>(["❤️","😂","👍","😮","😢","🔥"]);
 const [reactionLibraryOpen,setReactionLibraryOpen]=useState(false);
 const [reactionBurst,setReactionBurst]=useState<string|null>(null);
 const reactionBurstTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const reactionBurstClear=useRef<ReturnType<typeof setTimeout>|null>(null);
 function startReactionBurst(emoji:string){if(reactionBurstTimer.current)clearTimeout(reactionBurstTimer.current);reactionBurstTimer.current=setTimeout(()=>{setReactionBurst(emoji);if(reactionBurstClear.current)clearTimeout(reactionBurstClear.current);reactionBurstClear.current=setTimeout(()=>setReactionBurst(null),900);},260);}
 function stopReactionBurst(){if(reactionBurstTimer.current){clearTimeout(reactionBurstTimer.current);reactionBurstTimer.current=null;}}
 const [myStickers,setMyStickers]=useState<UserSticker[]>([]);
 const [stickerUrls,setStickerUrls]=useState<Record<string,string>>({});
 const [stickerPickerOpen,setStickerPickerOpen]=useState(false);
 const [stickerSaving,setStickerSaving]=useState(false);
 const [stickerProcessing,setStickerProcessing]=useState(false);
 const longPressTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>{if(!client||!userId)return;void client.from("user_message_reaction_preferences").select("emojis").eq("user_id",userId).maybeSingle().then(({data})=>{if(data?.emojis?.length){setReactionChoices(data.emojis);}});},[client,userId]);
 useEffect(()=>{if(!client||!userId)return;let active=true;void client.from("user_stickers").select("id,user_id,storage_path,label,created_at").eq("user_id",userId).order("created_at",{ascending:false}).then(async({data,error})=>{if(!active||error)return;const rows=(data??[]) as UserSticker[];setMyStickers(rows);const entries=await Promise.all(rows.map(async item=>{const {data:link}=await client.storage.from("chat-attachments").createSignedUrl(item.storage_path,3600);return [item.id,link?.signedUrl??""] as const;}));if(active)setStickerUrls(Object.fromEntries(entries.filter(x=>x[1])));});return()=>{active=false;};},[client,userId]);
 const [draft,setDraft]=useState("");
 const [busy,setBusy]=useState(false);
 const [uploading,setUploading]=useState(false);
 const [recording,setRecording]=useState(false);
 const [previewImage,setPreviewImage]=useState<{url:string;name:string;viewOnce?:boolean} | null>(null);
 const [pendingImage,setPendingImage]=useState<File|null>(null);
 const [pendingImages,setPendingImages]=useState<File[]>([]);
 const [uploadProgress,setUploadProgress]=useState<{done:number;total:number}|null>(null);
 const [loadedChatImages,setLoadedChatImages]=useState<Set<string>>(()=>new Set());
 const [showImageModePicker,setShowImageModePicker]=useState(false);
 const [stickerCreationMode,setStickerCreationMode]=useState(false);
 const [galleryOpen,setGalleryOpen]=useState(false);
 const [galleryKind,setGalleryKind]=useState<"image"|"video">("image");
 const [galleryItems,setGalleryItems]=useState<GalleryItem[]>([]);
 const [galleryLoading,setGalleryLoading]=useState(false);
 const [galleryError,setGalleryError]=useState("");
 const [galleryAlbum,setGalleryAlbum]=useState("all");
 const [gallerySelected,setGallerySelected]=useState<GalleryItem|null>(null);
 const [gallerySelectedItems,setGallerySelectedItems]=useState<GalleryItem[]>([]);
 const [galleryBusy,setGalleryBusy]=useState(false);

 const [cameraOpen,setCameraOpen]=useState(false);
 const [cameraFacing,setCameraFacing]=useState<"environment"|"user">("environment");
 const [cameraFilter,setCameraFilter]=useState("none");
 const [cameraTorch,setCameraTorch]=useState(false);
 const [cameraPortrait,setCameraPortrait]=useState(false);
 const [cameraRecording,setCameraRecording]=useState(false);
 const [cameraError,setCameraError]=useState("");
 const cameraVideo=useRef<HTMLVideoElement>(null);
 const cameraStream=useRef<MediaStream|null>(null);
 const videoRecorder=useRef<MediaRecorder|null>(null);
 const videoRecordingStream=useRef<MediaStream|null>(null);
 const videoChunks=useRef<Blob[]>([]);
 const videoFrame=useRef<number>(0);
 const videoDrawing=useRef(false);
 useEffect(()=>{if(!cameraOpen||!cameraStream.current||!cameraVideo.current)return;cameraVideo.current.srcObject=cameraStream.current;void cameraVideo.current.play().catch(()=>{});},[cameraOpen,cameraFacing]);
 useEffect(()=>()=>{videoDrawing.current=false;videoRecordingStream.current?.getTracks().forEach(track=>track.stop());cameraStream.current?.getTracks().forEach(track=>track.stop());},[]);
 const [openMessageMenu,setOpenMessageMenu]=useState<string|null>(null);
 const [forwardMessage,setForwardMessage]=useState<Message|null>(null);
 const [showForwardPicker,setShowForwardPicker]=useState(false);
 const chatHistoryArmed=useRef(false);
 const imageInput=useRef<HTMLInputElement>(null);
 const videoStickerInput=useRef<HTMLInputElement>(null);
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
  const {data,error}=await client.from("direct_messages").select("id,sender_id,recipient_id,body,created_at,reply_to_id,attachment_path,attachment_type,attachment_name,deleted_at,view_once,viewed_at,view_limit,view_count").or(`and(sender_id.eq.${userId},recipient_id.eq.${friend.user_id}),and(sender_id.eq.${friend.user_id},recipient_id.eq.${userId})`).order("created_at",{ascending:true}).limit(200);
  if(error){onNotice(tx("تعذر تحميل البيانات. حاول مرة أخرى.","Could not load the data. Please try again."));return;}
  const visibleRows=(data??[]).filter((m:any)=>!m.deleted_at);const hydrated=await Promise.all(visibleRows.map(async(m:any)=>{if(!m.attachment_path||(m.view_limit??(m.view_once?1:0))>0)return m;const {data:link}=await client.storage.from("chat-attachments").createSignedUrl(m.attachment_path,3600);return {...m,attachment_url:link?.signedUrl??null};}));setMessages(hydrated as Message[]);
  const ids=visibleRows.map((m:any)=>m.id);if(ids.length){const {data:reactionRows}=await client.from("message_reactions").select("id,message_id,user_id,emoji").in("message_id",ids);setMessageReactions((reactionRows??[]) as MessageReaction[]);}else setMessageReactions([]);
  await client.from("direct_messages").update({read_at:new Date().toISOString()}).eq("recipient_id",userId).eq("sender_id",friend.user_id).is("read_at",null);
 },[client,userId,onNotice]);
 useEffect(()=>{if(!client||!selected)return;void loadMessages(selected);const channel=client.channel("chat-"+userId+"-"+selected.user_id).on("postgres_changes",{event:"*",schema:"public",table:"message_reactions"},(payload:any)=>{const row=(payload.new||payload.old) as MessageReaction;if(!row?.message_id)return;if(payload.eventType==="DELETE"){setMessageReactions(prev=>prev.filter(r=>r.id!==row.id));}else setMessageReactions(prev=>prev.some(r=>r.id===row.id)?prev.map(r=>r.id===row.id?row:r):[...prev,row]);}).on("postgres_changes",{event:"*",schema:"public",table:"direct_messages"},async(payload:any)=>{const row=(payload.new||payload.old) as Message;if(!row||!((row.sender_id===userId&&row.recipient_id===selected.user_id)||(row.sender_id===selected.user_id&&row.recipient_id===userId)))return;if(payload.eventType==="DELETE"||row.deleted_at){setMessages(prev=>prev.filter(m=>m.id!==row.id));return;}let item:Message=row;if(row.attachment_path&&!row.deleted_at&&(row.view_limit??(row.view_once?1:0))===0){const {data:link}=await client.storage.from("chat-attachments").createSignedUrl(row.attachment_path,3600);item={...row,attachment_url:link?.signedUrl??null};}setMessages(prev=>prev.some(m=>m.id===item.id)?prev.map(m=>m.id===item.id?item:m):[...prev,item].sort((a,b)=>a.created_at.localeCompare(b.created_at)));}).subscribe();return()=>{void client.removeChannel(channel);};},[client,selected,userId,loadMessages]);
 async function toggleReaction(message:Message,emoji:string){if(!client||message.id.startsWith("local-"))return;const existing=messageReactions.find(r=>r.message_id===message.id&&r.user_id===userId);if(existing?.emoji===emoji){const {error}=await client.from("message_reactions").delete().eq("id",existing.id).eq("user_id",userId);if(error){onNotice(tx("تعذر إزالة التفاعل.","Could not remove reaction."));return;}setMessageReactions(prev=>prev.filter(r=>r.id!==existing.id));}else if(existing){const {data,error}=await client.from("message_reactions").update({emoji}).eq("id",existing.id).eq("user_id",userId).select("id,message_id,user_id,emoji").single();if(error||!data){onNotice(tx("تعذر تحديث التفاعل.","Could not update reaction."));return;}setMessageReactions(prev=>prev.map(r=>r.id===existing.id?data as MessageReaction:r));}else{const {data,error}=await client.from("message_reactions").insert({message_id:message.id,user_id:userId,emoji}).select("id,message_id,user_id,emoji").single();if(error||!data){onNotice(tx("تعذر إضافة التفاعل.","Could not add reaction."));return;}setMessageReactions(prev=>[...prev,data as MessageReaction]);}setOpenMessageMenu(null);}
 async function unsendMessage(message:Message){if(!client||message.sender_id!==userId||message.deleted_at)return;const stamp=new Date().toISOString();const oldPath=message.attachment_path;const {data,error}=await client.from("direct_messages").update({body:"",attachment_path:null,attachment_type:null,attachment_name:null,deleted_at:stamp}).eq("id",message.id).eq("sender_id",userId).select("id").maybeSingle();if(error){console.error("Unsend message failed",error);onNotice(tx("فشل حذف الرسالة: ","تعذر حذف الرسالة: ")+(error.message||error.code||"خطأ غير معروف"));return;}if(!data){onNotice(tx("لم يتم حذف الرسالة: لم تسمح قاعدة البيانات بالتعديل.","Message was not deleted: the database did not allow the update."));return;}setMessages(prev=>prev.filter(m=>m.id!==message.id));if(oldPath){const {error:removeError}=await client.storage.from("chat-attachments").remove([oldPath]);if(removeError)console.warn("Deleted message attachment cleanup failed",removeError.message);}}
 async function downloadImage(url:string,name:string){try{const response=await fetch(url);if(!response.ok)throw new Error("Download failed");const blob=await response.blob();const objectUrl=URL.createObjectURL(blob);const a=document.createElement("a");a.href=objectUrl;a.download=name||"funkshelf-image";document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(objectUrl);}catch(error){console.warn("Image download failed",error);onNotice(tx("تعذر تنزيل الصورة. حاول مرة أخرى.","Could not download the image. Please try again."));}}
 async function sendMessage(e:FormEvent){e.preventDefault();if(!client||!selected||!draft.trim())return;const body=draft.trim();setDraft("");await createMessage(body,null,null,null,0,replyTo?.id??null);}
 async function storeSticker(file:File,sourceMessageId:string|null=null):Promise<UserSticker>{if(!client)throw new Error("Chat is unavailable");const ext=file.type.includes("webm")?"webm":file.type.includes("mp4")?"mp4":file.type.includes("quicktime")?"mov":file.type.includes("webp")?"webp":file.type.includes("jpeg")?"jpg":"png";const path=userId+"/stickers/"+Date.now()+"-"+Math.random().toString(36).slice(2)+"."+ext;const {error:uploadError}=await client.storage.from("chat-attachments").upload(path,file,{contentType:file.type||"image/png",upsert:false});if(uploadError)throw uploadError;const label=(file.name.replace(/\\.[^.]+$/,"").trim()||tx("ملصق جديد","New sticker")).slice(0,80);const {data,error}=await client.from("user_stickers").insert({user_id:userId,storage_path:path,label,source_message_id:sourceMessageId}).select("id,user_id,storage_path,label,created_at").single();if(error||!data){await client.storage.from("chat-attachments").remove([path]);throw error||new Error("Could not save sticker");}const sticker=data as UserSticker;const {data:link}=await client.storage.from("chat-attachments").createSignedUrl(path,3600);if(link?.signedUrl)setStickerUrls(prev=>({...prev,[sticker.id]:link.signedUrl}));setMyStickers(prev=>[sticker,...prev]);return sticker;}
 async function saveMessageAsSticker(message:Message){if(!client||!message.attachment_path||message.attachment_type!=="sticker"||stickerSaving)return;setStickerSaving(true);try{let url=message.attachment_url;if(!url){const {data,error}=await client.storage.from("chat-attachments").createSignedUrl(message.attachment_path,120);if(error||!data?.signedUrl)throw error||new Error("Sticker unavailable");url=data.signedUrl;}const response=await fetch(url);if(!response.ok)throw new Error("Could not download sticker");const blob=await response.blob();const file=new File([blob],message.attachment_name||"sticker.png",{type:blob.type||"image/png"});await storeSticker(file,message.id);setOpenMessageMenu(null);onNotice(tx("أُضيف الستيكر إلى ملصقاتك.","Sticker added to My Stickers."));}catch(error:any){onNotice(tx("تعذر حفظ الستيكر: ","Could not save sticker: ")+(error?.message||""));}finally{setStickerSaving(false);}}
 async function createVideoSticker(file:File){if(!client||!selected||stickerProcessing)return;if(!file.type.startsWith("video/")){onNotice(tx("اختر ملف فيديو صالحاً.","Choose a valid video file."));return;}if(file.size>15*1024*1024){onNotice(tx("حجم الفيديو يجب ألا يتجاوز 15 ميغابايت.","Video must be 15 MB or smaller."));return;}setStickerProcessing(true);try{onNotice(tx("جارٍ عزل الشخص وإزالة الخلفية من إطارات الفيديو...","AI is separating the subject from each video frame..."));const transparentBlob=await createAutoCutoutVideoSticker(file);const cleanName=(file.name.replace(/\\.[^.]+$/,"").trim()||"animated-sticker")+".webm";const transparentFile=new File([transparentBlob],cleanName,{type:"video/webm"});const saved=await storeSticker(transparentFile);const sent=await createMessage("",saved.storage_path,"sticker",saved.label,0,null);if(sent){setStickerPickerOpen(false);onNotice(tx("تم إنشاء الستيكر المتحرك بخلفية شفافة وإرساله وحفظه.","Transparent animated sticker created, sent, and saved."));}}catch(error:any){console.warn("Animated sticker cutout failed",error);onNotice(tx("تعذر إنشاء الستيكر المتحرك: ","Could not create animated sticker: ")+(error?.message||""));}finally{setStickerProcessing(false);}}
 async function createAndSendSticker(file:File){if(!client||!selected||stickerProcessing)return;setStickerProcessing(true);try{onNotice(tx("جارٍ قصّ العنصر من الصورة...","Cutting the subject from the photo..."));const blob=await createAutoCutoutSticker(file);const baseName=file.name.replace(/\\.[^.]+$/,"").trim()||"sticker";const stickerFile=new File([blob],baseName+"-sticker.png",{type:"image/png"});const saved=await storeSticker(stickerFile);const sent=await createMessage("",saved.storage_path,"sticker",saved.label,0,null);if(sent){setStickerPickerOpen(false);onNotice(tx("تم إنشاء الستيكر وإرساله وحفظه في مكتبتك.","Sticker created, sent, and saved to your library."));}}catch(error:any){console.warn("Sticker cutout failed",error);onNotice(tx("تعذر قصّ الصورة تلقائياً. جرّب صورة أوضح يظهر فيها العنصر بوضوح.","Automatic cutout failed. Try a clearer photo with a distinct subject."));}finally{setStickerProcessing(false);}}
 async function sendSavedSticker(sticker:UserSticker){if(!client||!selected||uploading)return;const ok=await createMessage("",sticker.storage_path,"sticker",sticker.label,0,null);if(ok)setStickerPickerOpen(false);}
 async function removeSavedSticker(sticker:UserSticker){if(!client)return;const {error}=await client.from("user_stickers").delete().eq("id",sticker.id).eq("user_id",userId);if(error){onNotice(tx("تعذر حذف الستيكر من مكتبتك.","Could not remove sticker from your library."));return;}setMyStickers(prev=>prev.filter(item=>item.id!==sticker.id));setStickerUrls(prev=>{const next={...prev};delete next[sticker.id];return next;});}
 async function createMessage(body:string,path:string|null,type:string|null,name:string|null,viewLimit=0,replyId:string|null=replyTo?.id??null):Promise<boolean>{if(!client||!selected)return false;const friend=selected;const tempId="local-"+Date.now()+"-"+Math.random().toString(36).slice(2);const optimistic:Message={id:tempId,sender_id:userId,recipient_id:friend.user_id,body,created_at:new Date().toISOString(),attachment_path:path,attachment_type:type,attachment_name:name,view_once:viewLimit===1,view_limit:viewLimit,view_count:0,reply_to_id:replyId};setMessages(prev=>[...prev,optimistic]);const {data:sent,error}=await client.from("direct_messages").insert({sender_id:userId,recipient_id:friend.user_id,body,attachment_path:path,attachment_type:type,attachment_name:name,view_once:viewLimit===1,view_limit:viewLimit,view_count:0,reply_to_id:replyId}).select("id,sender_id,recipient_id,body,created_at,reply_to_id,attachment_path,attachment_type,attachment_name,deleted_at,view_once,viewed_at,view_limit,view_count").single();if(error||!sent){setMessages(prev=>prev.filter(m=>m.id!==tempId));if(body)setDraft(body);onNotice(tx("تعذر حفظ الرسالة: ","Could not save the message: ")+(error?.message||"Unknown error"));return false;}let saved:Message=sent as Message;if(path&&viewLimit===0){const {data:link,error:linkError}=await client.storage.from("chat-attachments").createSignedUrl(path,3600);if(linkError)console.warn("Attachment link creation failed",linkError.message);saved={...saved,attachment_url:link?.signedUrl??null};}setMessages(prev=>prev.map(m=>m.id===tempId?saved:m).filter((m,i,all)=>all.findIndex(x=>x.id===m.id)===i));if(replyId===replyTo?.id)setReplyTo(null);void client.functions.invoke("send-push-notification",{body:{kind:"messages",message_id:sent.id}}).then(({error:pushError})=>{if(pushError)console.warn("Message push failed",pushError.message);});return true;}
 async function sendImageBatch(files:File[],viewLimit=0){if(!client||!selected||uploading||!files.length)return;const valid=files.filter(file=>file.type.startsWith("image/"));if(!valid.length){onNotice(tx("اختر صوراً صالحة.","Choose valid images."));return;}const oversized=valid.filter(file=>file.size>10*1024*1024);if(oversized.length){onNotice(tx("توجد صورة يتجاوز حجمها 10 ميغابايت؛ أزلها وحاول مجدداً.","One or more photos exceed 10 MB. Remove them and try again."));return;}setUploading(true);setUploadProgress({done:0,total:valid.length});let done=0;let failed=0;try{for(let start=0;start<valid.length;start+=3){const batch=valid.slice(start,start+3);await Promise.all(batch.map(async(file)=>{const ext=(file.name.split(".").pop()||"jpg").replace(/[^a-z0-9]/gi,"").slice(0,8)||"jpg";const path=userId+"/"+Date.now()+"-"+Math.random().toString(36).slice(2)+"."+ext;try{const {error}=await client!.storage.from("chat-attachments").upload(path,file,{contentType:(file.type||"image/jpeg").split(";")[0].trim().toLowerCase(),upsert:false});if(error)throw error;const saved=await createMessage("",path,"image",file.name,viewLimit);if(!saved){await client!.storage.from("chat-attachments").remove([path]);failed++;}}catch(error:any){failed++;console.warn("Batch image upload failed",error);}}));done+=batch.length;setUploadProgress({done,total:valid.length});}}finally{setUploading(false);setUploadProgress(null);if(failed)onNotice(tx("تعذر إرسال "+failed+" صورة. تحقق من الاتصال وحاول مجدداً.","Could not send "+failed+" photo(s). Check your connection and try again."));}} async function sendAttachment(file:File,type:"image"|"audio"|"file",viewLimit=0){if(!client||!selected||uploading)return;if(type==="image"&&!file.type.startsWith("image/")){onNotice(tx("اختر صورة صالحة.","Choose a valid image."));return;}if(type==="audio"&&!file.type.startsWith("audio/")){onNotice(tx("اختر ملفاً صوتياً صالحاً.","Choose a valid audio file."));return;}const uploadFile=file;const max=type==="image"?10:15;if(uploadFile.size>max*1024*1024){onNotice(tx("حجم الملف كبير جداً. الحد الأقصى 15 ميغابايت.","File is too large. The maximum size is 15 MB."));return;}setUploading(true);const ext=(uploadFile.name.split(".").pop()||(type==="image"?"jpg":type==="audio"?"webm":"bin")).replace(/[^a-z0-9]/gi,"").slice(0,8)||"bin";const path=userId+"/"+Date.now()+"-"+Math.random().toString(36).slice(2)+"."+ext;const contentType=(uploadFile.type||"application/octet-stream").split(";")[0].trim().toLowerCase();try{const {error:uploadError}=await client.storage.from("chat-attachments").upload(path,uploadFile,{contentType,upsert:false});if(uploadError){onNotice(tx("تعذر رفع الملف: ","Could not upload the file: ")+uploadError.message);return;}const saved=await createMessage("",path,type,uploadFile.name,viewLimit);if(!saved){const {error:cleanupError}=await client.storage.from("chat-attachments").remove([path]);if(cleanupError)console.warn("Orphan attachment cleanup failed",cleanupError.message);}}catch(error:any){onNotice(tx("تعذر إرسال المرفق: ","Could not send attachment: ")+(error?.message||"Unknown error"));}finally{setUploading(false);}}

 async function openNativeGallery(kind:"image"|"video"="image",forSticker=false){
  setGalleryKind(kind);setGalleryAlbum("all");setGallerySelected(null);setGallerySelectedItems([]);setStickerCreationMode(forSticker);setGalleryError("");setGalleryItems([]);setGalleryOpen(true);setGalleryLoading(true);
  try{const result=await NativeMediaGallery.getMedia({kind});setGalleryItems(result.items??[]);}
  catch(error:any){console.error("FunkShelf in-app gallery failed",error);setGalleryError(error?.message||tx("تعذر تحميل وسائط الجهاز. تحقق من إذن الصور والفيديو ثم أعد المحاولة.","Could not load device media. Check photo/video permission and retry."));}
  finally{setGalleryLoading(false);}
 }
 async function selectNativeGalleryItems(items:GalleryItem[]){if(galleryBusy||!items.length)return;setGalleryBusy(true);try{const files=await Promise.all(items.map(async item=>{const result=await NativeMediaGallery.getMediaFile({id:item.id,kind:"image"});const raw=atob(result.base64);const bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);return new File([bytes],result.name||item.name,{type:result.mimeType||item.mimeType});}));setGalleryOpen(false);setGallerySelectedItems([]);setPendingImages(files);setPendingImage(files[0]??null);setShowImageModePicker(files.length>0);}catch(error:any){onNotice(tx("تعذر تحميل الصور المحددة: ","Could not load selected photos: ")+(error?.message||""));}finally{setGalleryBusy(false);}}
 async function selectNativeGalleryItem(item:GalleryItem){
  if(galleryBusy)return;setGalleryBusy(true);
  try{
   const result=await NativeMediaGallery.getMediaFile({id:item.id,kind:galleryKind});
   const raw=atob(result.base64);const bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
   const file=new File([bytes],result.name||item.name,{type:result.mimeType||item.mimeType});
   setGalleryOpen(false);setGallerySelected(null);
   if(galleryKind==="image"){if(stickerCreationMode){setStickerCreationMode(false);void createAndSendSticker(file);}else{setPendingImage(file);setShowImageModePicker(true);}}
   else if(stickerCreationMode){setStickerCreationMode(false);void createVideoSticker(file);}
   else{await sendAttachment(file,"file");}
  }catch(error:any){onNotice(tx("تعذر تحميل الملف المحدد: ","Could not load the selected media: ")+(error?.message||""));}
  finally{setGalleryBusy(false);}
 }

 async function onMediaPicked(e:ChangeEvent<HTMLInputElement>,type:"image"|"audio"|"file"){const files=Array.from(e.target.files??[]);e.target.value="";if(!files.length)return;if(type==="image"){if(stickerCreationMode){setStickerCreationMode(false);void createAndSendSticker(files[0]);return;}setPendingImages(files);setPendingImage(files[0]);setShowImageModePicker(true);return;}await sendAttachment(files[0],type);}
 function startReply(message:Message){if(message.deleted_at)return;setReplyTo(message);setOpenMessageMenu(null);setTimeout(()=>document.querySelector<HTMLInputElement>(".ig-compose input:not([type=file])")?.focus(),40);}
 function onMessageTouchStart(e:React.TouchEvent<HTMLDivElement>,m:Message){if(longPressTimer.current)clearTimeout(longPressTimer.current);longPressActivated.current=false;swipeStart.current={id:m.id,x:e.touches[0].clientX,y:e.touches[0].clientY};longPressTimer.current=setTimeout(()=>{longPressActivated.current=true;lastMessageTap.current=null;swipeStart.current=null;setOpenMessageMenu(m.id);},520);}
 function onMessageTouchEnd(e:React.TouchEvent<HTMLDivElement>,m:Message){if(longPressTimer.current)clearTimeout(longPressTimer.current);if(longPressActivated.current){longPressActivated.current=false;swipeStart.current=null;return;}const start=swipeStart.current;swipeStart.current=null;if(!start||start.id!==m.id||m.deleted_at)return;const touch=e.changedTouches[0];const dx=touch.clientX-start.x;const dy=touch.clientY-start.y;if(Math.abs(dx)>=68&&Math.abs(dx)>Math.abs(dy)*1.25){lastMessageTap.current=null;if(m.sender_id!==userId)startReply(m);return;}if(Math.abs(dx)>24||Math.abs(dy)>24)return;const now=Date.now();const previous=lastMessageTap.current;if(previous&&previous.id===m.id&&now-previous.time<=320&&Math.abs(touch.clientX-previous.x)<=32&&Math.abs(touch.clientY-previous.y)<=32){lastMessageTap.current=null;void toggleReaction(m,reactionChoices[0]);return;}lastMessageTap.current={id:m.id,time:now,x:touch.clientX,y:touch.clientY};}
 async function startInAppCamera(facing: "environment"|"user"=cameraFacing){setCameraError("");if(!navigator.mediaDevices?.getUserMedia){setCameraError(tx("الكاميرا المباشرة غير مدعومة في هذا المتصفح أو الإصدار.","Live camera is not supported in this browser or app version."));setCameraOpen(true);return;}try{cameraStream.current?.getTracks().forEach(t=>t.stop());const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:facing},width:{ideal:1920},height:{ideal:1080}}});cameraStream.current=stream;setCameraFacing(facing);setCameraOpen(true);}catch(error:any){setCameraError(error?.name==="NotAllowedError"?tx("اسمح لـ FunkShelf باستخدام الكاميرا من إعدادات الهاتف.","Allow FunkShelf to use the camera in your phone settings."):tx("تعذر تشغيل الكاميرا: ","Could not start camera: ")+(error?.message||""));setCameraOpen(true);}}
 function closeInAppCamera(){if(videoRecorder.current&&videoRecorder.current.state!=="inactive"){videoRecorder.current.onstop=null;videoRecorder.current.stop();}videoRecordingStream.current?.getTracks().forEach(t=>t.stop());videoRecordingStream.current=null;videoDrawing.current=false;if(videoFrame.current)cancelAnimationFrame(videoFrame.current);cameraStream.current?.getTracks().forEach(t=>t.stop());cameraStream.current=null;setCameraRecording(false);setCameraTorch(false);setCameraOpen(false);}
 async function toggleCameraTorch(){const track=cameraStream.current?.getVideoTracks()[0] as (MediaStreamTrack & {applyConstraints?:(c:MediaTrackConstraints)=>Promise<void>;getCapabilities?:()=>any})|undefined;if(!track?.applyConstraints||!(track.getCapabilities?.() as any)?.torch){onNotice(tx("الفلاش غير مدعوم في هذه الكاميرا.","Flash is not supported by this camera."));return;}try{await track.applyConstraints({advanced:[{torch:!cameraTorch} as any]});setCameraTorch(v=>!v);}catch{onNotice(tx("تعذر تشغيل الفلاش على هذا الجهاز.","Could not toggle flash on this device."));}}
 async function captureCameraPhoto(){const video=cameraVideo.current;if(!video||!video.videoWidth)return;const canvas=document.createElement("canvas");canvas.width=video.videoWidth;canvas.height=video.videoHeight;const ctx=canvas.getContext("2d");if(!ctx)return;ctx.save();ctx.filter=cameraPortrait?"contrast(1.06) saturate(1.08) brightness(1.03)":cameraFilter;if(cameraFacing==="user"){ctx.translate(canvas.width,0);ctx.scale(-1,1);}ctx.drawImage(video,0,0,canvas.width,canvas.height);ctx.restore();const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/jpeg",0.92));if(!blob){onNotice(tx("تعذر التقاط الصورة.","Could not capture the photo."));return;}const file=new File([blob],"funkshelf-camera-"+Date.now()+".jpg",{type:"image/jpeg"});closeInAppCamera();setPendingImage(file);setShowImageModePicker(true);}
 async function startCameraVideo(){
  const video=cameraVideo.current;
  if(!video||!cameraStream.current)return;
  let audio:MediaStream|null=null;
  let combined:MediaStream|null=null;
  try{
   audio=await navigator.mediaDevices.getUserMedia({audio:true});
   const canvas=document.createElement("canvas");
   canvas.width=video.videoWidth||1280;
   canvas.height=video.videoHeight||720;
   const ctx=canvas.getContext("2d");
   if(!ctx){audio.getTracks().forEach(t=>t.stop());return;}
   videoDrawing.current=true;
   const draw=()=>{
    if(!videoDrawing.current)return;
    ctx.save();
    ctx.filter=cameraPortrait?"contrast(1.06) saturate(1.08)":cameraFilter;
    if(cameraFacing==="user"){ctx.translate(canvas.width,0);ctx.scale(-1,1);}
    ctx.drawImage(video,0,0,canvas.width,canvas.height);
    ctx.restore();
    videoFrame.current=requestAnimationFrame(draw);
   };
   setCameraRecording(true);
   draw();
   combined=new MediaStream([...canvas.captureStream(30).getVideoTracks(),...audio.getAudioTracks()]);
   videoRecordingStream.current=combined;
   const mime=["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"].find(t=>MediaRecorder.isTypeSupported(t));
   const recorderInstance=new MediaRecorder(combined,mime?{mimeType:mime}:undefined);
   videoChunks.current=[];
   recorderInstance.ondataavailable=e=>{if(e.data.size)videoChunks.current.push(e.data);};
   recorderInstance.onerror=()=>{onNotice(tx("حدث خطأ أثناء تسجيل الفيديو.","An error occurred while recording video."));};
   recorderInstance.onstop=()=>{
    videoDrawing.current=false;
    if(videoFrame.current)cancelAnimationFrame(videoFrame.current);
    audio?.getTracks().forEach(t=>t.stop());
    combined?.getTracks().forEach(t=>t.stop());
    videoRecordingStream.current=null;
    setCameraRecording(false);
    const blob=new Blob(videoChunks.current,{type:recorderInstance.mimeType||"video/webm"});
    if(blob.size>15*1024*1024){onNotice(tx("الفيديو أكبر من الحد المسموح (15 ميغابايت).","Video exceeds the 15 MB upload limit."));return;}
    const file=new File([blob],"funkshelf-video-"+Date.now()+".webm",{type:blob.type});
    closeInAppCamera();
    void sendAttachment(file,"file");
   };
   videoRecorder.current=recorderInstance;
   recorderInstance.start(250);
  }catch(error:any){
   audio?.getTracks().forEach(t=>t.stop());
   combined?.getTracks().forEach(t=>t.stop());
   videoRecordingStream.current=null;
   videoDrawing.current=false;
   if(videoFrame.current)cancelAnimationFrame(videoFrame.current);
   setCameraRecording(false);
   onNotice(error?.name==="NotAllowedError"?tx("اسمح باستخدام الميكروفون لتسجيل صوت الفيديو.","Allow microphone access to record video audio."):tx("تعذر بدء الفيديو: ","Could not start video: ")+(error?.message||""));
  }
 }
 function stopCameraVideo(){if(videoRecorder.current&&videoRecorder.current.state!=="inactive")videoRecorder.current.stop();}
 function chooseImageMode(viewLimit:number){const files=pendingImages.length?pendingImages:(pendingImage?[pendingImage]:[]);setPendingImage(null);setPendingImages([]);setShowImageModePicker(false);if(files.length>1)void sendImageBatch(files,viewLimit);else if(files[0])void sendAttachment(files[0],"image",viewLimit);}
 async function openLimitedImage(message:Message){if(!client||!message.attachment_path)return;const limit=message.view_limit??(message.view_once?1:0);if(limit===0||(message.view_count??0)>=limit)return;const {data:link,error:linkError}=await client.storage.from("chat-attachments").createSignedUrl(message.attachment_path,20);if(linkError||!link?.signedUrl){onNotice(tx("تعذر فتح الصورة. ربما انتهت المشاهدات المتاحة.","Could not open the photo. Its available views may be used up."));return;}const {data,error}=await client.rpc("consume_direct_message_photo_view",{p_message_id:message.id});if(error||!data){onNotice(tx("انتهت المشاهدات المتاحة لهذه الصورة.","This photo has no views remaining."));return;}const stamp=new Date().toISOString();setMessages(prev=>prev.map(m=>m.id===message.id?{...m,view_count:(m.view_count??0)+1,viewed_at:m.viewed_at||stamp}:m));setPreviewImage({url:link.signedUrl,name:message.attachment_name||"funkshelf-image",viewOnce:true});}
 async function toggleRecording(){if(recording){try{recorder.current?.stop();}catch(error){console.warn("Voice recorder stop failed",error);}setRecording(false);return;}if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==="undefined"){onNotice(tx("تسجيل الصوت غير مدعوم في هذا الإصدار من التطبيق أو يحتاج إذن الميكروفون.","Voice recording is not supported in this app build or microphone permission is unavailable."));return;}let stream:MediaStream|null=null;try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});const candidates=["audio/webm;codecs=opus","audio/webm","audio/mp4"];const mime=candidates.find(t=>MediaRecorder.isTypeSupported(t));const rec=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);audioChunks.current=[];rec.ondataavailable=e=>{if(e.data&&e.data.size>0)audioChunks.current.push(e.data);};rec.onerror=e=>{console.error("Voice recorder error",e);onNotice(tx("حدث خطأ أثناء تسجيل الصوت.","An error occurred while recording audio."));};rec.onstop=()=>{stream?.getTracks().forEach(t=>t.stop());setRecording(false);const blob=new Blob(audioChunks.current,{type:rec.mimeType||"audio/webm"});if(blob.size){const ext=blob.type.includes("mp4")?"m4a":"webm";void sendAttachment(new File([blob],"voice-"+Date.now()+"."+ext,{type:blob.type}),"audio");}else onNotice(tx("لم يتم تسجيل صوت. حاول مرة أخرى.","No audio was recorded. Please try again."));};recorder.current=rec;rec.start(250);setRecording(true);}catch(error:any){stream?.getTracks().forEach(t=>t.stop());console.warn("Microphone permission failed",error);onNotice(tx("تعذر تشغيل الميكروفون: ","Could not start the microphone: ")+(error?.message||"Check microphone permission."));}}

 useEffect(()=>{if(!client||!userId||!initialFriendUserId)return;let active=true;void client.from("user_profiles").select("user_id,username,display_name,bio,avatar_url,banner_url").eq("user_id",initialFriendUserId).maybeSingle().then(({data})=>{if(active&&data){setSelected(data as Profile);onInitialFriendOpened?.();}});return()=>{active=false;};},[client,userId,initialFriendUserId,onInitialFriendOpened]);
 const display=(p:Profile|null)=>p?.display_name?.trim()||tx("عضو FunkShelf","FunkShelf member");
 async function copyMessage(message:Message){const value=message.body||message.attachment_name||"";if(!value){onNotice(tx("لا يوجد نص لنسخه.","There is no text to copy."));return;}try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(value);else{const field=document.createElement("textarea");field.value=value;document.body.appendChild(field);field.select();document.execCommand("copy");field.remove();}onNotice(tx("تم نسخ الرسالة.","Message copied."));}catch{onNotice(tx("تعذر نسخ الرسالة.","Could not copy the message."));}setOpenMessageMenu(null);}
 async function forwardMessageTo(friend:Profile){const message=forwardMessage;if(!message||!client)return;setShowForwardPicker(false);setForwardMessage(null);setOpenMessageMenu(null);if(message.body){const {error}=await client.from("direct_messages").insert({sender_id:userId,recipient_id:friend.user_id,body:message.body,attachment_path:null,attachment_type:null,attachment_name:null,view_once:false});if(error)onNotice(tx("تعذر إعادة توجيه الرسالة.","Could not forward the message."));else onNotice(tx("تمت إعادة توجيه الرسالة.","Message forwarded."));return;}if(!message.attachment_path||!message.attachment_type)return;try{let url=message.attachment_url;if(!url){const {data,error}=await client.storage.from("chat-attachments").createSignedUrl(message.attachment_path,60);if(error||!data?.signedUrl)throw new Error("Attachment unavailable");url=data.signedUrl;}const response=await fetch(url);if(!response.ok)throw new Error("Attachment download failed");const blob=await response.blob();const file=new File([blob],message.attachment_name||"forwarded-file",{type:blob.type||"application/octet-stream"});const ext=(file.name.split(".").pop()||"bin").replace(/[^a-z0-9]/gi,"").slice(0,8)||"bin";const path=userId+"/"+Date.now()+"-"+Math.random().toString(36).slice(2)+"."+ext;const {error:uploadError}=await client.storage.from("chat-attachments").upload(path,file,{contentType:file.type||"application/octet-stream",upsert:false});if(uploadError)throw uploadError;const {error}=await client.from("direct_messages").insert({sender_id:userId,recipient_id:friend.user_id,body:"",attachment_path:path,attachment_type:message.attachment_type,attachment_name:file.name,view_once:false});if(error){await client.storage.from("chat-attachments").remove([path]);throw error;}onNotice(tx("تمت إعادة توجيه المرفق.","Attachment forwarded."));}catch(error){console.warn("Forward failed",error);onNotice(tx("تعذر إعادة توجيه المرفق.","Could not forward the attachment."));}}
 useEffect(()=>{if(!selected)return;if(!chatHistoryArmed.current){chatHistoryArmed.current=true;window.history.pushState({funkshelfChat:true},"");}const onBack=()=>{if(previewImage){setPreviewImage(null);window.history.pushState({funkshelfChat:true},"");return;}if(showForwardPicker){setShowForwardPicker(false);setForwardMessage(null);window.history.pushState({funkshelfChat:true},"");return;}if(stickerPickerOpen){setStickerPickerOpen(false);window.history.pushState({funkshelfChat:true},"");return;}if(cameraOpen){closeInAppCamera();window.history.pushState({funkshelfChat:true},"");return;}if(showImageModePicker){setShowImageModePicker(false);setPendingImage(null);window.history.pushState({funkshelfChat:true},"");return;}if(openMessageMenu){setOpenMessageMenu(null);window.history.pushState({funkshelfChat:true},"");return;}if(showForwardPicker||showImageModePicker||previewImage){window.history.pushState({funkshelfChat:true},"");return;}setSelected(null);chatHistoryArmed.current=false;};window.addEventListener("popstate",onBack);return()=>window.removeEventListener("popstate",onBack);},[selected,previewImage,showForwardPicker,showImageModePicker,openMessageMenu,cameraOpen,stickerPickerOpen]);

 return <div className="social-hub">{reactionBurst&&<div className="ig-reaction-burst" aria-hidden="true"><span key={reactionBurst}>{reactionBurst}</span></div>}
  {selected?<section className="ig-chat">
    <header className="ig-chat-header">
      <button className="ig-back" onClick={()=>{setSelected(null);if(chatHistoryArmed.current){chatHistoryArmed.current=false;window.history.back();}}} aria-label={tx("العودة","Back")}><ArrowLeft size={21}/></button>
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
      <div className="ig-message-list">{messages.map(m=><div key={m.id} className={"ig-message-row "+(m.sender_id===userId?"outgoing":"incoming")}><div className="ig-message-bubble" data-message-id={m.id} onTouchStart={e=>onMessageTouchStart(e,m)} onTouchEnd={e=>onMessageTouchEnd(e,m)} onTouchMove={e=>{if(longPressTimer.current)clearTimeout(longPressTimer.current);if(swipeStart.current&&Math.abs(e.touches[0].clientY-swipeStart.current.y)>18)swipeStart.current=null;}} onTouchCancel={()=>{if(longPressTimer.current)clearTimeout(longPressTimer.current);longPressActivated.current=false;swipeStart.current=null;}} onContextMenu={e=>{e.preventDefault();lastMessageTap.current=null;longPressActivated.current=true;setOpenMessageMenu(m.id);}}>
       {m.reply_to_id&&(()=>{const original=messages.find(item=>item.id===m.reply_to_id);return <button type="button" className="ig-reply-quote" onClick={()=>{const target=document.querySelector<HTMLElement>('[data-message-id="'+m.reply_to_id+'"]');target?.scrollIntoView({behavior:"smooth",block:"center"});}}><b>{original?.sender_id===userId?tx("أنت","You"):display(selected)}</b><span>{original?.deleted_at?tx("رسالة محذوفة","Deleted message"):original?.body?.replace(/\\r\\n|\\n|\\r/g,"\n")||original?.attachment_name||tx("مرفق","Attachment")}</span></button>;})()}
       {m.deleted_at?<p className="ig-deleted-message"><i/> {tx("تم حذف هذه الرسالة","You unsent a message")}</p>:<>{m.body&&<p>{m.body.replace(/\\r\\n|\\n|\\r/g,"\n")}</p>}
       {(m.view_limit??(m.view_once?1:0))>0&&m.attachment_type==="image"&&<button type="button" className="chat-view-once-trigger" disabled={m.sender_id!==userId&&(m.view_count??0)>=(m.view_limit??1)} onClick={()=>m.sender_id===userId?undefined:void openLimitedImage(m)}>{m.sender_id===userId?tx("صورة محدودة · "+(m.view_count??0)+"/"+m.view_limit+" مشاهدة","Limited photo · "+(m.view_count??0)+"/"+m.view_limit+" views"):((m.view_count??0)>=(m.view_limit??1)?tx("انتهت المشاهدات المتاحة","No views remaining"):tx("اضغط لعرض الصورة · متبقي "+((m.view_limit??1)-(m.view_count??0)),"Tap to view · "+((m.view_limit??1)-(m.view_count??0))+" views left"))}</button>}
       {m.attachment_url&&m.attachment_type==="image"&&(m.view_limit??(m.view_once?1:0))===0&&<button type="button" className="chat-image-preview-trigger" onClick={()=>setPreviewImage({url:m.attachment_url!,name:m.attachment_name||"funkshelf-image"})} aria-label={tx("عرض الصورة","View image")}><span className={"chat-image-reveal "+(loadedChatImages.has(m.id)?"is-loaded":"")}><img className="chat-attachment-image" src={m.attachment_url} alt={m.attachment_name||tx("صورة","Image")} onLoad={()=>setLoadedChatImages(prev=>{const next=new Set(prev);next.add(m.id);return next;})}/>{!loadedChatImages.has(m.id)&&<span className="chat-image-loading"><i className="fs-gallery-spinner"/>{tx("جارٍ تحميل الصورة...","Loading photo...")}</span>}</span></button>}
       {m.attachment_url&&m.attachment_type==="sticker"&&<button type="button" className="ig-sticker-preview" onClick={()=>setPreviewImage({url:m.attachment_url!,name:m.attachment_name||"sticker.png"})} aria-label={tx("عرض الستيكر","View sticker")}>{m.attachment_name?.match(/\\.(mp4|webm|mov)$/i)?<video src={m.attachment_url} muted autoPlay loop playsInline preload="metadata"/>:<img src={m.attachment_url} alt={m.attachment_name||tx("ستيكر","Sticker")}/>}</button>}
       {m.attachment_url&&m.attachment_type==="audio"&&<audio className="chat-attachment-audio" controls preload="metadata" src={m.attachment_url}/>}
       {m.attachment_url&&m.attachment_type==="file"&&<a className="chat-attachment-file" href={m.attachment_url} target="_blank" rel="noreferrer" download={m.attachment_name||undefined}><Paperclip size={15}/> {m.attachment_name||tx("تنزيل الملف","Download file")}</a>}
       {m.attachment_path&&!m.attachment_url&&<small>{tx("المرفق غير متاح حالياً.","Attachment is not currently available.")}</small>}
       <small className="ig-message-time">{new Date(m.created_at).toLocaleTimeString(language==="ar"?"ar":"en",{hour:"2-digit",minute:"2-digit"})}</small>{messageReactions.filter(r=>r.message_id===m.id).length>0&&<div className="ig-message-reactions">{Array.from(new Set(messageReactions.filter(r=>r.message_id===m.id).map(r=>r.emoji))).map(emoji=>{const own=messageReactions.some(r=>r.message_id===m.id&&r.user_id===userId&&r.emoji===emoji);return <button type="button" key={emoji} disabled={!own&&!reactionChoices.includes(emoji)} className={own?"selected":""} onClick={()=>void toggleReaction(m,emoji)}>{emoji}<small>{messageReactions.filter(r=>r.message_id===m.id&&r.emoji===emoji).length}</small></button>})}</div>}{openMessageMenu===m.id&&<><button type="button" className="ig-message-menu-dismiss" aria-label={tx("إغلاق القائمة","Close message menu")} onClick={()=>{setOpenMessageMenu(null);setReactionLibraryOpen(false);}}/><div className="ig-message-menu" role="menu" onClick={e=>e.stopPropagation()}><div className="ig-reaction-picker-wrap"><div className="ig-reaction-picker" aria-label={tx("ردود الفعل","Reactions")}>{reactionChoices.map(emoji=><button type="button" key={emoji} aria-label={emoji} onPointerDown={()=>startReactionBurst(emoji)} onPointerUp={stopReactionBurst} onPointerLeave={stopReactionBurst} onPointerCancel={stopReactionBurst} onContextMenu={e=>e.preventDefault()} onClick={()=>void toggleReaction(m,emoji)}>{emoji}</button>)}<button type="button" className="ig-reaction-more" aria-label={tx("المزيد من الإيموجيات","More emojis")} onClick={()=>setReactionLibraryOpen(v=>!v)}>＋</button></div>{reactionLibraryOpen&&<div className="ig-reaction-library">{availableReactionChoices.map(emoji=><button type="button" key={emoji} onPointerDown={()=>startReactionBurst(emoji)} onPointerUp={stopReactionBurst} onPointerLeave={stopReactionBurst} onPointerCancel={stopReactionBurst} onContextMenu={e=>e.preventDefault()} onClick={()=>{setReactionLibraryOpen(false);void toggleReaction(m,emoji);}}>{emoji}</button>)}</div>}</div><button type="button" onClick={()=>startReply(m)}><MessageCircle size={15}/>{tx("رد","Reply")}</button><button type="button" onClick={()=>void copyMessage(m)}><Copy size={15}/>{tx("نسخ","Copy")}</button><button type="button" onClick={()=>{setForwardMessage(m);setShowForwardPicker(true);setOpenMessageMenu(null);}}><Forward size={15}/>{tx("إعادة توجيه","Forward")}</button>{m.attachment_type==="sticker"&&m.attachment_path&&(m.view_limit??0)===0&&<button type="button" onClick={()=>void saveMessageAsSticker(m)} disabled={stickerSaving}><Sticker size={15}/>{tx("إضافة إلى ملصقاتي","Add to My Stickers")}</button>}{m.sender_id===userId&&<button type="button" className="danger" onClick={()=>{setOpenMessageMenu(null);void unsendMessage(m);}}><Trash2 size={15}/>{tx("حذف","Delete")}</button>}</div></>}</>}</div></div>
      )}{messages.length===0&&<p className="ig-empty">{tx("هذه بداية محادثتكما. أرسل رسالة!","This is the beginning of your conversation. Say hello!")}</p>}</div>
    </div>
    {replyTo&&<div className="ig-reply-compose"><div><b>{tx("الرد على","Replying to")} {replyTo.sender_id===userId?tx("أنت","you"):display(selected)}</b><span>{replyTo.body||replyTo.attachment_name||tx("مرفق","Attachment")}</span></div><button type="button" aria-label={tx("إلغاء الرد","Cancel reply")} onClick={()=>setReplyTo(null)}>×</button></div>}
    {stickerPickerOpen&&<section className="ig-sticker-tray" aria-label={tx("ملصقاتي","My stickers")}><div className="ig-sticker-picker-header"><b>{tx("ملصقاتي","My Stickers")}</b><button type="button" onClick={()=>setStickerPickerOpen(false)} aria-label={tx("إغلاق","Close")}>×</button></div><p className="ig-sticker-help">{tx("أنشئ ملصقاً بخطوة واحدة: اختر صورة واضحة وسنقصّ العنصر تلقائياً. للفيديو اختر مقطعاً قصيراً حتى 8 ثوانٍ.","Make a sticker in one step: choose a clear photo and we’ll cut out the subject automatically. For video, choose a short clip up to 8 seconds.")}</p><div className="ig-sticker-grid">{myStickers.map(sticker=><div className="ig-sticker-cell" key={sticker.id}><button type="button" className="ig-sticker-send" onClick={()=>void sendSavedSticker(sticker)} title={tx("إرسال الستيكر","Send sticker")}>{sticker.storage_path.match(/\\.(mp4|webm|mov)$/i)?<video src={stickerUrls[sticker.id]||""} muted autoPlay loop playsInline preload="metadata"/>:<img src={stickerUrls[sticker.id]||""} alt={sticker.label}/>}</button><button type="button" className="ig-sticker-remove" onClick={()=>void removeSavedSticker(sticker)} aria-label={tx("حذف الستيكر","Remove sticker")}>×</button></div>)}</div>{myStickers.length===0&&<p className="ig-sticker-empty">{tx("لا توجد ملصقات بعد. أنشئ ملصقاً من صورة.","No stickers yet. Create one from a photo.")}</p>}<div className="ig-sticker-create-actions"><button type="button" className="ig-sticker-create" onClick={()=>void openNativeGallery("image",true)} disabled={stickerProcessing}><ImagePlus size={17}/>{tx("إنشاء ملصق من صورة","Create from photo")}</button><button type="button" className="ig-sticker-create" onClick={()=>void openNativeGallery("video",true)} disabled={stickerProcessing}><Film size={17}/>{tx("إنشاء ملصق متحرك","Create animated sticker")}</button></div>{stickerProcessing&&<div className="ig-sticker-progress"><span className="fs-gallery-spinner"/>{tx("نجهّز ملصقك تلقائياً...","Preparing your sticker automatically...")}</div>}</section>}

    {galleryOpen&&<div className="fs-gallery-backdrop" role="dialog" aria-modal="true" aria-label={tx("معرض FunkShelf","FunkShelf Gallery")}>
      <section className="fs-gallery">
        <header className="fs-gallery-header"><div><b>{tx("المعرض","Gallery")}</b><small>{tx("صورك وفيديوهاتك على الجهاز","Photos and videos on your device")}</small></div><button type="button" onClick={()=>setGalleryOpen(false)} aria-label={tx("إغلاق","Close")}>×</button></header>
        <div className="fs-gallery-tabs"><button type="button" className={galleryKind==="image"?"active":""} onClick={()=>{setGalleryKind("image");setGallerySelected(null);void openNativeGallery("image",stickerCreationMode);}}>{tx("الصور","Photos")}</button><button type="button" className={galleryKind==="video"?"active":""} onClick={()=>{setGalleryKind("video");setGallerySelected(null);void openNativeGallery("video",stickerCreationMode);}}>{tx("الفيديوهات","Videos")}</button></div>
        <div className="fs-gallery-albums"><select value={galleryAlbum} onChange={e=>setGalleryAlbum(e.target.value)}><option value="all">{tx("كل الألبومات","All albums")}</option>{Array.from(new Set(galleryItems.map(item=>item.bucket))).map(album=><option key={album} value={album}>{album}</option>)}</select><span>{galleryItems.filter(item=>galleryAlbum==="all"||item.bucket===galleryAlbum).length} {tx("عنصر","items")}</span></div>
        {galleryLoading?<div className="fs-gallery-loading"><span className="fs-gallery-spinner"/>{tx("جارٍ تحميل الصور...","Loading media...")}</div>:galleryError?<div className="fs-gallery-error"><p>{galleryError}</p><button type="button" onClick={()=>void openNativeGallery(galleryKind,stickerCreationMode)}>{tx("إعادة المحاولة","Retry")}</button></div>:<div className="fs-gallery-grid">{galleryItems.filter(item=>galleryAlbum==="all"||item.bucket===galleryAlbum).map(item=>{const chosen=galleryKind==="image"&&!stickerCreationMode?gallerySelectedItems.some(x=>x.id===item.id):gallerySelected?.id===item.id;return <button type="button" key={item.id} className={chosen?"selected":""} onClick={()=>{if(galleryKind==="image"&&!stickerCreationMode){setGallerySelectedItems(prev=>prev.some(x=>x.id===item.id)?prev.filter(x=>x.id!==item.id):[...prev,item]);}else setGallerySelected(item);}}><img src={item.thumbnail?"data:image/jpeg;base64,"+item.thumbnail:""} alt={item.name}/>{galleryKind==="video"&&<span className="fs-gallery-video-mark"><Film size={16}/></span>}{chosen&&<span className="fs-gallery-selected-check">✓</span>}<small>{item.name}</small></button>})}</div>}
        {!galleryLoading&&galleryItems.length===0&&<p className="fs-gallery-empty">{tx("لا توجد وسائط في هذا الألبوم.","No media found in this album.")}</p>}
        <footer className="fs-gallery-footer"><span>{galleryKind==="image"&&!stickerCreationMode?(gallerySelectedItems.length?tx("تم اختيار "+gallerySelectedItems.length+" صور","Selected "+gallerySelectedItems.length+" photos"):tx("اختر عدة صور","Select multiple photos")):(gallerySelected?gallerySelected.name:tx("اختر صورة أو فيديو","Select a photo or video"))}</span><button type="button" disabled={galleryBusy||(galleryKind==="image"&&!stickerCreationMode?!gallerySelectedItems.length:!gallerySelected)} onClick={()=>galleryKind==="image"&&!stickerCreationMode?void selectNativeGalleryItems(gallerySelectedItems):gallerySelected&&void selectNativeGalleryItem(gallerySelected)}>{galleryBusy?tx("جارٍ التحميل...","Loading..."):tx("متابعة","Continue")}</button></footer>
      </section>
    </div>}

    {uploadProgress&&<div className="ig-upload-progress"><span className="fs-gallery-spinner"/><span>{tx("جارٍ إرسال الصور... ","Sending photos... ")}{uploadProgress.done}/{uploadProgress.total}</span><div><i style={{width:(uploadProgress.done/uploadProgress.total*100)+"%"}}/></div></div>}\n    <form className="ig-compose" onSubmit={sendMessage}>
      <input ref={imageInput} hidden type="file" accept="image/*" multiple onChange={e=>void onMediaPicked(e,"image")}/><input ref={videoStickerInput} hidden type="file" accept="video/mp4,video/webm,video/quicktime" onChange={e=>{const file=e.target.files?.[0];e.target.value="";setStickerCreationMode(false);if(file)void createVideoSticker(file);}}/>
      
      <input ref={fileInput} hidden type="file" accept="*/*" onChange={e=>void onMediaPicked(e,"file")}/>
      <button type="button" title={tx("فتح الكاميرا المباشرة","Open live camera")} onClick={()=>void startInAppCamera("environment")} disabled={uploading}><Camera size={21}/></button>
      <button type="button" title={tx("ملصقاتي","My stickers")} onClick={()=>setStickerPickerOpen(true)} disabled={uploading}><Sticker size={21}/></button>
      <button type="button" title={tx("اختيار صورة","Choose photo")} onClick={()=>void openNativeGallery("image",false)} disabled={uploading}><ImagePlus size={21}/></button>
      <button type="button" title={tx("إرفاق ملف","Attach file")} onClick={()=>fileInput.current?.click()} disabled={uploading}><Paperclip size={20}/></button>
      <button type="button" className={recording?"is-recording":""} title={recording?tx("إيقاف التسجيل","Stop recording"):tx("تسجيل صوت","Record voice")} onClick={()=>void toggleRecording()} disabled={uploading}>{recording?<Square size={19}/>:<Mic size={20}/>}</button>
      <div className="ig-input-wrap"><input value={draft} onChange={e=>setDraft(e.target.value)} maxLength={4000} placeholder={uploading?tx("جارٍ الرفع...","Uploading..."):tx("اكتب رسالة...","Message...")}/><button type="submit" disabled={uploading||!draft.trim()} aria-label={tx("إرسال","Send")}><Send size={20}/></button></div>
    </form>

    {cameraOpen&&<div className="ig-camera-backdrop" role="dialog" aria-modal="true" aria-label={tx("الكاميرا المباشرة","Live camera")}><div className="ig-camera-card"><div className="ig-camera-top"><b><Camera size={18}/> {tx("كاميرا FunkShelf","FunkShelf Camera")}</b><button type="button" onClick={closeInAppCamera} aria-label={tx("إغلاق","Close")}><X size={22}/></button></div>{cameraError?<div className="ig-camera-error">{cameraError}<button type="button" onClick={()=>void startInAppCamera(cameraFacing)}>{tx("إعادة المحاولة","Retry")}</button></div>:<><div className="ig-camera-view"><video ref={cameraVideo} autoPlay playsInline muted style={{filter:cameraPortrait?"contrast(1.06) saturate(1.08) brightness(1.03)":cameraFilter,transform:cameraFacing==="user"?"scaleX(-1)":"none"}}/><span className="ig-camera-mode-label">{cameraPortrait?tx("تأثير بورتريه","Portrait look"):cameraRecording?tx("تسجيل الفيديو","Recording video"):tx("صورة","Photo")}</span></div><div className="ig-camera-filters">{[{id:"none",label:tx("طبيعي","Normal"),filter:"none"},{id:"warm",label:tx("دافئ","Warm"),filter:"sepia(.22) saturate(1.25)"},{id:"mono",label:tx("أبيض وأسود","Mono"),filter:"grayscale(1)"},{id:"vivid",label:tx("زاهي","Vivid"),filter:"saturate(1.7) contrast(1.12)"},{id:"cool",label:tx("بارد","Cool"),filter:"hue-rotate(18deg) saturate(1.15)"},{id:"dream",label:tx("ناعم","Soft"),filter:"brightness(1.08) contrast(.9) saturate(1.15)"}].map(item=><button type="button" key={item.id} className={cameraFilter===item.filter&&!cameraPortrait?"active":""} onClick={()=>{setCameraFilter(item.filter);setCameraPortrait(false);}}>{item.label}</button>)}</div><div className="ig-camera-tools"><button type="button" onClick={()=>void toggleCameraTorch()}><Zap size={18}/>{cameraTorch?tx("إطفاء الفلاش","Flash off"):tx("الفلاش","Flash")}</button><button type="button" onClick={()=>void startInAppCamera(cameraFacing==="environment"?"user":"environment")}><SwitchCamera size={18}/>{tx("قلب الكاميرا","Flip")}</button><button type="button" className={cameraPortrait?"active":""} onClick={()=>setCameraPortrait(v=>!v)}><Aperture size={18}/>{tx("بورتريه","Portrait")}</button></div><div className="ig-camera-actions">{cameraRecording?<button type="button" className="record-stop" onClick={stopCameraVideo}><Square size={18}/>{tx("إيقاف الفيديو","Stop video")}</button>:<><button type="button" className="video-start" onClick={()=>void startCameraVideo()}><Video size={18}/>{tx("فيديو","Video")}</button><button type="button" className="photo-capture" onClick={()=>void captureCameraPhoto()}><Camera size={23}/>{tx("التقاط صورة","Capture photo")}</button><button type="button" onClick={()=>{setCameraFilter("none");setCameraPortrait(false);}}><RotateCcw size={18}/>{tx("إعادة ضبط","Reset")}</button></>}</div></>}</div></div>}
    {showForwardPicker&&forwardMessage&&<div className="ig-image-mode-backdrop" role="dialog" aria-modal="true" aria-label={tx("إعادة توجيه الرسالة","Forward message")}><div className="ig-image-mode-card"><b>{tx("إرسال إلى صديق","Send to a friend")}</b>{friends.map(friend=><button type="button" key={friend.user_id} onClick={()=>void forwardMessageTo(friend)}><Forward size={17}/><span>{display(friend)}<small>@{friend.username||"user"}</small></span></button>)}{friends.length===0&&<small>{tx("لا يوجد أصدقاء لإعادة التوجيه إليهم.","No friends available to forward to.")}</small>}<button type="button" className="ig-image-mode-cancel" onClick={()=>{setShowForwardPicker(false);setForwardMessage(null);}}>{tx("إلغاء","Cancel")}</button></div></div>}
    {showImageModePicker&&pendingImage&&<div className="ig-image-mode-backdrop" role="dialog" aria-modal="true" aria-label={tx("طريقة عرض الصورة","Photo viewing option")}><div className="ig-image-mode-card"><b>{tx("كيف تريد إرسال الصورة؟","How should this photo be sent?")}</b><button type="button" onClick={()=>chooseImageMode(1)}><Eye size={18}/><span>{tx("عرض مرة واحدة","View once")}<small>{tx("تختفي بعد فتحها","Disappears after it is opened")}</small></span></button><button type="button" onClick={()=>chooseImageMode(2)}><Eye size={18}/><span>{tx("عرض مرتين","View twice")}<small>{tx("يمكن فتحها مرتين فقط","Can be opened only twice")}</small></span></button><button type="button" onClick={()=>chooseImageMode(0)}><ImagePlus size={18}/><span>{tx("تبقى دائماً","Keep forever")}<small>{tx("تبقى في المحادثة دون حد للمشاهدة","Stays in the chat with unlimited views")}</small></span></button><button type="button" className="ig-image-mode-cancel" onClick={()=>{setPendingImage(null);setPendingImages([]);setShowImageModePicker(false);}}>{tx("إلغاء","Cancel")}</button></div></div>}
    {previewImage&&<div className="ig-image-viewer" role="dialog" aria-modal="true" aria-label={tx("عرض الصورة","Image viewer")} onClick={()=>setPreviewImage(null)}><div className="ig-image-viewer-toolbar" onClick={e=>e.stopPropagation()}><span>{previewImage.name}</span><button type="button" onClick={()=>void downloadImage(previewImage.url,previewImage.name)} aria-label={tx("تنزيل الصورة","Download image")}><Download size={21}/></button><button type="button" onClick={()=>setPreviewImage(null)} aria-label={tx("إغلاق","Close")}><X size={22}/></button></div><img src={previewImage.url} alt={previewImage.name} onClick={e=>e.stopPropagation()}/></div>}
   </section>:<>
   <h2><Users size={21}/> {tx("الأصدقاء والمحادثات","Friends & chats")}</h2>
   <form className="friend-search" onSubmit={searchPeople}><input value={term} onChange={e=>setTerm(e.target.value)} placeholder={tx("اكتب بداية الاسم أو اسم المستخدم للبحث...","Type the beginning of a name or username...")} required/><button className="primary-btn" disabled={busy}><Search size={17}/> {tx("بحث","Search")}</button></form>
   {results.length>0&&<><h3>{tx("نتائج البحث","Search results")}</h3><div className="social-list">{results.map(p=><div className="social-person" key={p.user_id}><img src={p.avatar_url||""} alt="" onError={e=>{e.currentTarget.style.visibility="hidden";}}/><div><b>{display(p)}</b><small>@{p.username}</small><small>{p.bio||tx("مستخدم FunkShelf","FunkShelf user")}</small></div><button className="secondary-btn" onClick={()=>sendRequest(p)}><UserPlus size={16}/> {tx("إضافة","Add")}</button></div>)}</div></>}
   <h3>{tx("طلبات الصداقة","Friend requests")} ({requests.length})</h3><div className="social-list">{requests.map(r=><div className="social-person" key={r.id}><img src={r.profile?.avatar_url||""} alt=""/><div><b>{display(r.profile)}</b><small>{tx("يريد إضافتك صديقاً","Wants to add you as a friend")}</small></div><button className="secondary-btn" onClick={()=>respond(r,true)}><Check size={16}/></button><button className="secondary-btn" onClick={()=>respond(r,false)}><X size={16}/></button></div>)}{requests.length===0&&<small>{tx("لا توجد طلبات جديدة.","No new requests.")}</small>}</div>
   <h3>{tx("أصدقائي","My friends")} ({friends.length})</h3><div className="social-list">{friends.map(p=><div className="social-person" key={p.user_id}><img src={p.avatar_url||""} alt=""/><div><b>{display(p)}</b><small>{p.bio||tx("عضو FunkShelf","FunkShelf member")}</small></div><button className="secondary-btn" title={tx("عرض الملف الشخصي","Show profile")} onClick={()=>onShowProfile?.(p)}><Eye size={16}/> {tx("عرض الملف","Show Profile")}</button><button className="primary-btn" title={tx("فتح المحادثة","Open chat")} onClick={()=>setSelected(p)}><MessageCircle size={16}/> {tx("محادثة","Chat")}</button></div>)}{friends.length===0&&<small>{tx("ابحث عن أصدقائك وأرسل طلبات صداقة لتبدأ المحادثات.","Find friends and send requests to start chatting.")}</small>}</div>
  </>}
 </div>;
}
