import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowDownToLine, Search, Sun, Moon, X, Gamepad2, Sparkles, Upload, UserRound, Star, Bug, ChevronRight, LogOut, RefreshCw, Instagram, Coins, Store, Headphones, Crown, Flame, Ghost, Heart, Skull, Disc3, Radio, Trophy, Rocket, Zap, Shield, Music2, Mail } from "lucide-react";
import { supabase } from "./lib/supabase";
import { Capacitor } from "@capacitor/core";
import { App as CapacitorApp } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { FileTransfer } from "@capacitor/file-transfer";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

type Mod = {id:string;title:string;creator:string;category:string;description:string;image:string;downloads:string;tag:string;storagePath:string|null};

const categories=["All Mods","Favorites","Featured","Crossover","Story","Horror","Original"];
const iconGlyphs:any={Sparkles,Gamepad2,Headphones,Crown,Flame,Ghost,Star,Heart,Skull,Disc3,Radio,Trophy,Rocket,Zap,Shield,Music2};
export default function App(){
 const [themeMode,setThemeMode]=useState<"system"|"light"|"dark">(()=>{const saved=localStorage.getItem("fs-theme");return saved==="light"||saved==="dark"?saved:"system";}); const [dark,setDark]=useState(()=>{const saved=localStorage.getItem("fs-theme");return saved==="dark"||(saved!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);});
 const [query,setQuery]=useState(""); const [category,setCategory]=useState("All Mods"); const [mods,setMods]=useState<Mod[]>([]);
 const [modal,setModal]=useState<"login"|"submit"|"report"|"rating"|"history"|"icons"|"tiktok"|"admin"|null>(null);
 const [user,setUser]=useState<any>(null); const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
 const [notice,setNotice]=useState(""); const [updateAvailable,setUpdateAvailable]=useState(false);
 const [tokenBalance,setTokenBalance]=useState(0); const [favorites,setFavorites]=useState<string[]>([]); const [downloadHistory,setDownloadHistory]=useState<any[]>([]); const [mySubmissions,setMySubmissions]=useState<any[]>([]); const [adminSubmissions,setAdminSubmissions]=useState<any[]>([]); const [adminFeedback,setAdminFeedback]=useState<any[]>([]); const [adminTikTok,setAdminTikTok]=useState<any[]>([]); const [adminMods,setAdminMods]=useState<any[]>([]); const [iconCatalog,setIconCatalog]=useState<any[]>([]); const [ownedIcons,setOwnedIcons]=useState<string[]>([]); const [selectedIcon,setSelectedIcon]=useState("fs-neon"); const [tiktokName,setTiktokName]=useState(""); const [tiktokProof,setTiktokProof]=useState(""); const [tiktokProofFile,setTiktokProofFile]=useState<File|null>(null); const [tiktokStatus,setTiktokStatus]=useState("not_submitted");
 useEffect(()=>{const apply=()=>setDark(themeMode==="system"?window.matchMedia("(prefers-color-scheme: dark)").matches:themeMode==="dark");apply();document.documentElement.dataset.theme=dark?"dark":"light";localStorage.setItem("fs-theme",themeMode);if(themeMode!=="system")return;const media=window.matchMedia("(prefers-color-scheme: dark)");const listener=()=>{const next=media.matches;setDark(next);document.documentElement.dataset.theme=next?"dark":"light";};media.addEventListener("change",listener);return()=>media.removeEventListener("change",listener);},[themeMode,dark]);
 useEffect(()=>{const onUpdate=()=>setUpdateAvailable(true);window.addEventListener("funkshelf-update-available",onUpdate);return()=>window.removeEventListener("funkshelf-update-available",onUpdate);},[]);
 async function checkAppUpdate(){if(Capacitor.isNativePlatform()){setNotice("تحديث APK المباشر سيُفعّل بعد إعداد مفتاح توقيع ثابت وقناة توزيع. لا تحذف التطبيق الحالي عند التحديث.");return;}if(!("serviceWorker" in navigator)){setNotice("App updates are not supported by this browser.");return;}const reg=await navigator.serviceWorker.getRegistration();if(!reg){setNotice("Update service is not active yet. Install FunkShelf and try again.");return;}try{await reg.update();if(reg.waiting){reg.waiting.postMessage({type:"SKIP_WAITING"});setNotice("Installing FunkShelf update…");}else{setNotice("You are using the latest available version.");setUpdateAvailable(false);}}catch{setNotice("Could not check for updates. Please try again.");}}
 useEffect(()=>{if(!supabase)return;
  let deepLinkListener:Promise<{remove:()=>void}>|null=null;
  if(Capacitor.isNativePlatform()){
   deepLinkListener=CapacitorApp.addListener("appUrlOpen",async({url})=>{try{const parsed=new URL(url);const code=parsed.searchParams.get("code");const oauthError=parsed.searchParams.get("error_description")||parsed.searchParams.get("error");if(oauthError){setNotice("تعذر تسجيل الدخول: "+oauthError);await Browser.close();return;}if(code){const {error}=await supabase!.auth.exchangeCodeForSession(code);if(error)setNotice("تعذر إكمال تسجيل الدخول: "+error.message);else{await Browser.close();setModal(null);setNotice("تم تسجيل الدخول بنجاح.");}}}catch(error){setNotice("تعذر إكمال تسجيل الدخول.");}});
  }
  supabase.auth.getSession().then(({data})=>{const u=data.session?.user??null;setUser(u);if(u)loadEconomy(true);});
  const {data}=supabase.auth.onAuthStateChange((_e,s)=>{const u=s?.user??null;setUser(u);if(u)loadEconomy(true);else{setTokenBalance(0);setOwnedIcons([]);}});
  return()=>{data.subscription.unsubscribe();if(deepLinkListener)void deepLinkListener.then(x=>x.remove());};
 },[]);
 useEffect(()=>{if(!supabase)return;supabase.from("icon_catalog").select("*").eq("active",true).order("sort_order").then(({data})=>{if(data)setIconCatalog(data);});},[]);
 async function loadEconomy(claimDaily=false){
  if(!supabase)return;
  if(claimDaily){const {data,error}=await supabase.rpc("claim_daily_login_reward");if(!error&&data){setTokenBalance(Number(data.balance??0));if(data.granted)setNotice("تمت إضافة مكافأة الدخول اليومية: +2 FS توكن");}}
  const [{data:wallet},{data:owned},{data:pref},{data:verification}]=await Promise.all([
   supabase.from("token_wallets").select("balance").maybeSingle(),
   supabase.from("user_owned_icons").select("icon_id"),
   supabase.from("user_icon_preferences").select("selected_icon_id").maybeSingle(),
   supabase.from("tiktok_follow_verifications").select("status").maybeSingle()
  ]);
  if(wallet)setTokenBalance(wallet.balance); if(owned)setOwnedIcons(owned.map((x:any)=>x.icon_id)); if(pref)setSelectedIcon(pref.selected_icon_id); if(verification)setTiktokStatus(verification.status);
  const [{data:favs},{data:history},{data:submissions}]=await Promise.all([supabase.from("user_favorites").select("mod_id"),supabase.from("download_history").select("id,clicked_at,mods(title,creator,cover_image)").order("clicked_at",{ascending:false}).limit(30),supabase.from("mod_submissions").select("id,title,status,moderator_note,created_at").order("created_at",{ascending:false}).limit(30)]);
  if(favs)setFavorites(favs.map((x:any)=>x.mod_id)); if(history)setDownloadHistory(history); if(submissions)setMySubmissions(submissions);
 }

 async function loadAdminQueue(){
  if(!supabase||user?.app_metadata?.role!=="admin"){setNotice("هذه الصفحة للمشرفين فقط.");return;}
  const results=await Promise.all([
   supabase.from("mod_submissions").select("*").in("status",["pending","changes_requested"]).order("created_at",{ascending:false}).limit(50),
   supabase.from("app_feedback").select("*").in("status",["open","in_review"]).order("created_at",{ascending:false}).limit(50),
   supabase.from("tiktok_follow_verifications").select("*").eq("status","pending").order("submitted_at",{ascending:false}).limit(50),
   supabase.from("mods").select("id,title,game_version").eq("status","approved").eq("is_archived",false).order("created_at",{ascending:false}).limit(100)
  ]);
  if(results[0].data)setAdminSubmissions(results[0].data);
  if(results[1].data)setAdminFeedback(results[1].data);
  if(results[2].data)setAdminTikTok(results[2].data);
  if(results[3].data)setAdminMods(results[3].data);
 }
 async function reviewSubmission(id:string,status:"rejected"|"changes_requested"){
  if(!supabase||!user)return;
  const note=status==="rejected"?"تم رفض الطلب بعد المراجعة.":"يرجى تعديل معلومات المود وإعادة الإرسال.";
  const {error}=await supabase.from("mod_submissions").update({status,moderator_note:note,reviewed_by:user.id,reviewed_at:new Date().toISOString()}).eq("id",id);
  if(error){setNotice(error.message);return;}setNotice("تم تحديث حالة طلب المود.");await loadAdminQueue();
 }
 async function reviewTikTok(userId:string,status:"approved"|"rejected"){
  if(!supabase)return;
  const note=status==="approved"?"تم التحقق من الإثبات.":"لم نتمكن من التحقق من المتابعة.";
  const {error}=await supabase.from("tiktok_follow_verifications").update({status,moderator_note:note,reviewed_at:new Date().toISOString()}).eq("user_id",userId);
  if(error){setNotice(error.message);return;}setNotice(status==="approved"?"تم التحقق. يمكن للمستخدم استلام 20 توكن.":"تم رفض طلب التحقق.");await loadAdminQueue();
 }
 async function archiveMod(id:string){
  if(!supabase)return;const {error}=await supabase.from("mods").update({is_archived:true,archived_at:new Date().toISOString()}).eq("id",id);
  if(error){setNotice(error.message);return;}setNotice("تمت أرشفة المود مع الاحتفاظ بسجله القديم.");await loadAdminQueue();await loadMods();
 }
 async function reviewFeedback(id:string,status:"resolved"|"closed"){
  if(!supabase)return;
  const {error}=await supabase.from("app_feedback").update({status}).eq("id",id);
  if(error){setNotice(error.message);return;}setNotice("تم تحديث حالة الملاحظة.");await loadAdminQueue();
 }
 async function publishMod(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!supabase||user?.app_metadata?.role!=="admin")return;
  const formElement=e.currentTarget;const form=new FormData(formElement);const file=form.get("package");
  if(!(file instanceof File)||!file.name.toLowerCase().endsWith(".zip")){setNotice("اختر ملف ZIP صالحاً.");return;}
  if(file.size>200*1024*1024){setNotice("الحد الأقصى لحزمة المود 200 ميغابايت.");return;}
  const row={title:String(form.get("title")||""),creator:String(form.get("creator")||""),category:String(form.get("category")||"Original"),description:String(form.get("description")||""),cover_image:String(form.get("cover")||"")||null,download_url:String(form.get("source")||"")||null,source_url:String(form.get("source")||"")||null,redistribution_license:String(form.get("license")||""),game_version:String(form.get("game_version")||"0.8.8"),engine:String(form.get("engine")||"V-Slice"),platforms:[String(form.get("platform")||"Android")],status:"pending",is_archived:false};
  const {data:created,error}=await supabase.from("mods").insert(row).select("id").single();
  if(error||!created){setNotice(error?.message??"تعذر إنشاء سجل المود.");return;}
  const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,"_");const path=String(created.id)+"/"+safeName;
  const upload=await supabase.storage.from("mod-packages").upload(path,file,{contentType:"application/zip",upsert:false});
  if(upload.error){setNotice("تم إنشاء السجل لكن فشل رفع ZIP: "+upload.error.message);return;}
  const {error:publishError}=await supabase.from("mods").update({storage_path:path,status:"approved"}).eq("id",created.id);
  if(publishError){setNotice("تم رفع الحزمة لكن لم تُنشر: "+publishError.message);return;}
  setNotice("تم نشر المود وحزمة ZIP بعد تأكيد صلاحية إعادة التوزيع.");formElement.reset();await loadMods();
 }
 async function loadMods(){
  if(!supabase)return;
  const {data}=await supabase.from("mods").select("id,title,creator,category,description,cover_image,download_count,featured,game_version,engine,platforms,storage_path").eq("status","approved").eq("is_archived",false).order("created_at",{ascending:false});
  if(data)setMods(data.map((m:any)=>({id:m.id,title:m.title,creator:m.creator,category:m.category,description:m.description??"",image:m.cover_image??"",downloads:String(m.download_count??0),tag:m.featured?"FEATURED":"COMMUNITY",storagePath:m.storage_path??null})));
 }
 async function downloadMod(mod:Mod){
  if(!supabase)return;
  if(!user){setNotice("سجّل الدخول أولاً حتى نحفظ التنزيل في سجلّك.");setModal("login");return;}
  if(!mod.storagePath){setNotice("لم تُرفع حزمة ZIP مصرح بها لهذا المود بعد.");return;}
  try{
   setNotice("جارٍ تجهيز رابط التنزيل الآمن…");
   const {data,error}=await supabase.storage.from("mod-packages").createSignedUrl(mod.storagePath,600,{download:true});
   if(error||!data?.signedUrl){setNotice(error?.message??"تعذر إنشاء رابط التنزيل.");return;}
   if(Capacitor.isNativePlatform()){
    const safeName=mod.title.replace(/[^a-zA-Z0-9_-]/g,"_");
    await Filesystem.mkdir({directory:Directory.Cache,path:"funkshelf",recursive:true});
    const filePath=`funkshelf/${safeName}.zip`;
    const fileUri=await Filesystem.getUri({directory:Directory.Cache,path:filePath});
    await FileTransfer.downloadFile({url:data.signedUrl,path:fileUri.uri});
    await Share.share({title:`${mod.title} ZIP`,text:"FunkShelf mod package",files:[fileUri.uri],dialogTitle:"Save or share mod ZIP"});
   }else{
    const link=document.createElement("a");link.href=data.signedUrl;link.download=`${mod.title}.zip`;link.rel="noopener";document.body.appendChild(link);link.click();link.remove();
   }
   const {error:historyError}=await supabase.from("download_history").insert({user_id:user.id,mod_id:mod.id});
   if(historyError){setNotice("تم التنزيل، لكن تعذر تحديث السجل: "+historyError.message);return;}
   const {data:history}=await supabase.from("download_history").select("id,clicked_at,mods(title,creator,cover_image)").order("clicked_at",{ascending:false}).limit(30);if(history)setDownloadHistory(history);
   setNotice("تم تجهيز حزمة المود وإضافتها إلى سجل التنزيلات.");
  }catch(error){setNotice("فشل التنزيل: "+(error instanceof Error?error.message:"خطأ غير معروف"));}
 }
 async function toggleFavorite(modId:string){
  if(!supabase||!user){setNotice("سجّل الدخول أولاً لحفظ المودات في المفضلة.");return;}
  const exists=favorites.includes(modId);
  const result=exists?await supabase.from("user_favorites").delete().eq("mod_id",modId):await supabase.from("user_favorites").insert({user_id:user.id,mod_id:modId});
  if(result.error){setNotice(result.error.message);return;}
  setFavorites(v=>exists?v.filter(id=>id!==modId):[...v,modId]);
 }
 async function buyIcon(iconId:string){
  if(!supabase||!user){setNotice("سجّل الدخول أولاً لشراء الأيقونات.");return;}
  const {data,error}=await supabase.rpc("purchase_icon",{p_icon_id:iconId});
  if(error){setNotice(error.message);return;}
  setTokenBalance(Number(data?.balance??tokenBalance));setOwnedIcons(v=>[...v,iconId]);setNotice("تم شراء الأيقونة بنجاح!"); 
 }
 async function chooseIcon(iconId:string){
  if(!supabase||!user)return;
  const {error}=await supabase.from("user_icon_preferences").upsert({user_id:user.id,selected_icon_id:iconId});
  if(error){setNotice(error.message);return;}setSelectedIcon(iconId);setNotice("تم اختيار أيقونة FunkShelf.");
 }
 async function submitTikTok(e:FormEvent){
  e.preventDefault();if(!supabase||!user)return;
  let proofPath=tiktokProof.trim()||null;
  if(tiktokProofFile){
   const safeName=tiktokProofFile.name.replace(/[^a-zA-Z0-9._-]/g,"_");
   const path=`${user.id}/${Date.now()}-${safeName}`;
   const upload=await supabase.storage.from("tiktok-proofs").upload(path,tiktokProofFile,{contentType:tiktokProofFile.type,upsert:false});
   if(upload.error){setNotice("تعذر رفع صورة الإثبات: "+upload.error.message);return;}
   proofPath=path;
  }
  const {error}=await supabase.from("tiktok_follow_verifications").upsert({user_id:user.id,tiktok_username:tiktokName.trim().replace(/^@/,""),proof_storage_path:proofPath,status:"pending",submitted_at:new Date().toISOString()});
  setNotice(error?"تعذر إرسال طلب التحقق: "+error.message:"تم إرسال طلب التحقق، وستُضاف 20 توكن بعد الموافقة.");if(!error){setTiktokStatus("pending");setModal(null);setTiktokProofFile(null);}
 }
 async function claimTikTokReward(){
  if(!supabase)return;const {data,error}=await supabase.rpc("claim_verified_tiktok_reward");
  if(error){setNotice(error.message);return;}setTokenBalance(Number(data?.balance??tokenBalance));setNotice("تمت إضافة مكافأة TikTok: +20 توكن.");
 }
 useEffect(()=>{if(!supabase)return;supabase.from("mods").select("id,title,creator,category,description,cover_image,download_count,featured,game_version,engine,platforms,storage_path").eq("status","approved").eq("is_archived",false).order("created_at",{ascending:false}).then(({data})=>{if(data?.length)setMods(data.map((m:any)=>({id:m.id,title:m.title,creator:m.creator,category:m.category,description:m.description??"",image:m.cover_image??"",downloads:String(m.download_count??0),tag:m.featured?"FEATURED":"COMMUNITY",storagePath:m.storage_path??null})));});},[]);
 const filtered=useMemo(()=>mods.filter(m=>(category==="All Mods"||category==="Favorites"&&favorites.includes(m.id)||category==="Featured"&&m.tag==="FEATURED"||m.category===category)&& (m.title+" "+m.creator+" "+m.description).toLowerCase().includes(query.toLowerCase())),[mods,category,query,favorites]);
 async function signInWithProvider(provider:"google"|"discord"|"facebook"){
  if(!supabase){setNotice("خدمة تسجيل الدخول غير مهيأة بعد.");return;}
  const providerNames={google:"Google",discord:"Discord",facebook:"Facebook"};
  const redirectTo=Capacitor.isNativePlatform()?"com.funkshelf.app://auth/callback":window.location.origin;
  const {data,error}=await supabase.auth.signInWithOAuth({provider,options:{redirectTo,skipBrowserRedirect:Capacitor.isNativePlatform()}});
  if(error){
   const message=error.message||"";
   if(/provider.*not enabled|unsupported provider/i.test(message))setNotice("تسجيل الدخول عبر "+providerNames[provider]+" غير مفعّل في Supabase بعد. افتح Auth > Sign In / Providers وفعّل هذا المزوّد ثم احفظ.");
   else setNotice("تعذر بدء تسجيل الدخول عبر "+providerNames[provider]+": "+message);
   return;
  }
  if(Capacitor.isNativePlatform()&&data.url){try{await Browser.open({url:data.url});}catch(e){setNotice("تعذر فتح صفحة تسجيل الدخول. تحقق من اتصال الإنترنت ثم حاول مجدداً.");}}
 }
 async function signIn(e:FormEvent){e.preventDefault();if(!supabase){setNotice("Connect Supabase in deployment settings first.");return;}const {error}=await supabase.auth.signInWithPassword({email,password});setNotice(error?.message??"Welcome back!");if(!error)setModal(null);}
 async function signUp(e:FormEvent){e.preventDefault();if(!supabase){setNotice("Connect Supabase in deployment settings first.");return;}const {error}=await supabase.auth.signUp({email,password});setNotice(error?.message??"Check your email to confirm your account.");}
 async function submitMod(e:FormEvent<HTMLFormElement>){e.preventDefault();if(!supabase||!user){setNotice("Sign in and connect Supabase to submit a mod.");return;}const f=new FormData(e.currentTarget);const {error}=await supabase.from("mod_submissions").insert({user_id:user.id,title:f.get("title"),creator:f.get("creator"),category:f.get("category"),description:f.get("description"),download_url:f.get("url"),source_url:f.get("source"),redistribution_license:f.get("license"),game_version:f.get("game_version"),engine:f.get("engine"),platforms:[String(f.get("platform")||"Android")],cover_image:f.get("image"),status:"pending"});setNotice(error?.message??"Submission sent for moderator review.");if(!error)setModal(null);}
 async function sendFeedback(e:FormEvent<HTMLFormElement>,kind:"bug"|"rating"){e.preventDefault();if(!supabase||!user){setNotice("Sign in to send feedback.");return;}const f=new FormData(e.currentTarget);const message=String(f.get("message")??"");const payload:{user_id:string;kind:"bug"|"rating";rating?:number;message:string}=kind==="bug"?{user_id:user.id,kind:"bug",message}:{user_id:user.id,kind:"rating",rating:Number(f.get("rating")),message};const {error}=await supabase.from("app_feedback").insert(payload);setNotice(error?.message??"Thanks for helping FunkShelf improve!");if(!error)setModal(null);}
 return <div className="app-shell"><header className="topbar"><a className="brand" href="#"><span className="brand-mark"><Gamepad2 size={22}/></span><span>Funk<span className="accent">Shelf</span><small>THE FNF MOD UNIVERSE</small></span></a><nav><a href="#discover">Discover</a><a href="#community">Community</a></nav><div className="top-actions"><button className="token-pill" onClick={()=>setModal("icons")}><span className="fs-coin">FS</span><b>{tokenBalance}</b></button><button className="shop-open" onClick={()=>setModal("icons")}><Store size={16}/> المتجر</button><button className="icon-btn" aria-label="Toggle theme" title={"Theme: "+themeMode+" (tap to change)"} onClick={()=>setThemeMode(v=>v==="system"?"light":v==="light"?"dark":"system")}>{themeMode==="system"?<Sparkles size={19}/>:dark?<Sun size={19}/>:<Moon size={19}/>}</button>{user?<>{user.app_metadata?.role==="admin"&&<button className="shop-open" onClick={async()=>{await loadAdminQueue();setModal("admin");}}>لوحة الإدارة</button>}<button className="profile-btn" onClick={()=>setModal("history")}><UserRound size={17}/>{user.email?.split("@")[0]}</button></>:<button className="sign-btn" onClick={()=>setModal("login")}>Sign in <ChevronRight size={16}/></button>}</div></header>
 <main><section className="hero"><div className="hero-copy"><div className="eyebrow"><Sparkles size={14}/> THE COMMUNITY-POWERED MOD LIBRARY</div><h1>Your next<br/><span>rhythm obsession.</span></h1><p>Discover the best Friday Night Funkin' mods, meet the creators, and find your next favourite beat.</p><div className="hero-actions"><a className="primary-btn" href="#discover">Explore mods <ArrowDownToLine size={17}/></a><button className="secondary-btn" onClick={()=>setModal("submit")}><Upload size={17}/> Submit a mod</button></div><div className="hero-meta"><span><i/> COMMUNITY CURATED</span><span>✦ MADE FOR THE FNF COMMUNITY</span></div></div><div className="hero-art"><div className="art-glow"/><div className="art-card art-back"><span>FUNK</span></div><div className="art-card art-front"><div className="art-label">NOW PLAYING</div><Gamepad2 size={74}/><strong>FUNK<br/>SHELF</strong><span className="equalizer"><i/><i/><i/><i/><i/><i/><i/></span></div><div className="floating-note">♫</div><div className="floating-chip">NEW BEATS<br/><b>EVERY WEEK</b></div></div></section>
 <section id="discover" className="discover"><div className="section-heading"><div><div className="eyebrow">YOUR NEXT FAVOURITE MOD</div><h2>Explore the shelf<span>.</span></h2></div><div className="searchbox"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search mods, creators..."/></div></div><div className="category-row">{categories.map(c=><button key={c} className={category===c?"category active":"category"} onClick={()=>setCategory(c)}>{c}</button>)}</div><div className="mod-grid">{filtered.map(m=><article className="mod-card" key={m.id}><div className="mod-cover"><img src={m.image} alt=""/><span className="mod-tag">{m.tag}</span><button className="download-fab" title="Open mod" onClick={()=>downloadMod(m)}><ArrowDownToLine size={18}/></button><button className={"favorite-fab "+(favorites.includes(m.id)?"is-favorite":"")} title="Favorite" onClick={()=>toggleFavorite(m.id)}><Heart size={17} fill={favorites.includes(m.id)?"currentColor":"none"}/></button></div><div className="mod-info"><div className="mod-category">{m.category}</div><h3>{m.title}</h3><p>{m.description}</p><div className="mod-footer"><span>BY <b>{m.creator}</b></span><span>↗ {m.downloads}</span></div></div></article>)}</div>{filtered.length===0&&<div className="empty">{query?"No matching mods found. Try another search.":"The 0.8.8 library is being curated. Mods will appear here after compatibility and redistribution permission are verified."}</div>}</section>
 <section id="community" className="community"><div><div className="eyebrow">BUILT BY THE COMMUNITY</div><h2>Got a mod worth sharing?</h2><p>Put your work on the shelf. Every submission is reviewed by our team before it goes live.</p></div><button className="primary-btn" onClick={()=>setModal("submit")}>Submit your mod <Upload size={17}/></button></section>
 <footer><a className="brand" href="#"><span className="brand-mark"><Gamepad2 size={20}/></span><span>Funk<span className="accent">Shelf</span></span></a><span>Not affiliated with the creators of Friday Night Funkin'. Respect mod creators and their download permissions.</span><div className="footer-links"><a href="https://www.tiktok.com/@broken_crown_1" target="_blank" rel="noopener noreferrer"><Music2 size={15}/> TikTok الشخصي</a><a href="https://www.instagram.com/broken_crown_1/" target="_blank" rel="noopener noreferrer"><Instagram size={15}/> Instagram</a><a href="https://www.tiktok.com/@theattackers7" target="_blank" rel="noopener noreferrer"><Music2 size={15}/> TikTok المطورين</a><a href="mailto:mohamedziadia023@gmail.com"><Mail size={15}/> البريد الإلكتروني</a><button onClick={checkAppUpdate}><RefreshCw size={15}/> {updateAvailable?"Install update":"Check for updates"}</button><button onClick={()=>setModal("rating")}><Star size={15}/> Rate app</button><button onClick={()=>setModal("report")}><Bug size={15}/> Report a bug</button></div></footer></main>
 {notice&&<div className="toast" role="status">{notice}<button onClick={()=>setNotice("")}><X size={15}/></button></div>}
 {modal&&<div className="modal-backdrop" onClick={()=>setModal(null)}><section className="modal" onClick={e=>e.stopPropagation()}><button className="close-btn" onClick={()=>setModal(null)}><X/></button>
 {modal==="admin"&&<><div className="eyebrow">FUNKSHELF MODERATION</div><h2>لوحة الإدارة</h2><p>طلبات المستخدمين ومراجعة البلاغات. لا تنشر حزمة قبل التحقق من إذن إعادة التوزيع.</p><h3>نشر مود جديد بحزمة ZIP</h3><form onSubmit={publishMod}><label>اسم المود<input name="title" required maxLength={120}/></label><label>اسم المطور<input name="creator" required/></label><label>التصنيف<select name="category"><option>Original</option><option>Crossover</option><option>Story</option><option>Horror</option></select></label><label>الإصدار<select name="game_version"><option>0.8.8</option><option>0.9-preview</option><option>0.7.x</option></select></label><label>المحرك<select name="engine"><option>V-Slice</option><option>Psych Engine</option><option>Other</option></select></label><label>المنصة<select name="platform"><option>Android</option><option>Windows</option><option>Linux</option><option>macOS</option></select></label><label>الوصف<textarea name="description" required/></label><label>رابط المصدر / صفحة المطور<input name="source" type="url" required/></label><label>رابط أو اسم إذن إعادة التوزيع<input name="license" required/></label><label>رابط صورة الغلاف (اختياري)<input name="cover" type="url"/></label><label>ملف ZIP (حد 200MB)<input name="package" type="file" accept=".zip,application/zip" required/></label><label className="permission-check"><input type="checkbox" required/> أؤكد أن لدينا إذناً صريحاً لاستضافة وإعادة توزيع جميع الملفات داخل هذه الحزمة.</label><button className="primary-btn full">رفع ونشر الحزمة</button></form><h3>المودات المنشورة والأرشفة ({adminMods.length})</h3><div className="account-list">{adminMods.map((m:any)=><div key={m.id}><b>{m.title}</b><small>FNF {m.game_version}</small><button className="secondary-btn" onClick={()=>archiveMod(m.id)}>أرشفة مع الاحتفاظ بالسجل</button></div>)}{adminMods.length===0&&<small>لا توجد مودات منشورة حالياً.</small>}</div><h3>طلبات المودات ({adminSubmissions.length})</h3><div className="account-list">{adminSubmissions.map((s:any)=><div key={s.id}><b>{s.title} — {s.creator}</b><small>{s.game_version} · {s.engine} · {(s.platforms??[]).join(", ")}</small><small>{s.description}</small><small>إذن التوزيع: {s.redistribution_license||"غير مذكور"}</small><div className="admin-actions"><button className="secondary-btn" onClick={()=>reviewSubmission(s.id,"changes_requested")}>طلب تعديل</button><button className="secondary-btn" onClick={()=>reviewSubmission(s.id,"rejected")}>رفض</button></div></div>)}{adminSubmissions.length===0&&<small>لا توجد طلبات مودات معلقة.</small>}</div><h3>طلبات التحقق من TikTok ({adminTikTok.length})</h3><div className="account-list">{adminTikTok.map((t:any)=><div key={t.user_id}><b>@{t.tiktok_username}</b><small>{t.proof_storage_path||"لا يوجد إثبات مرفق"}</small><div className="admin-actions"><button className="secondary-btn" onClick={async()=>{if(!t.proof_storage_path)return;if(String(t.proof_storage_path).startsWith("http")){window.open(t.proof_storage_path,"_blank","noopener");return;}const {data}=await supabase!.storage.from("tiktok-proofs").createSignedUrl(t.proof_storage_path,300);if(data?.signedUrl)window.open(data.signedUrl,"_blank","noopener");}}>عرض الإثبات</button><button className="secondary-btn" onClick={()=>reviewTikTok(t.user_id,"approved")}>موافقة +20</button><button className="secondary-btn" onClick={()=>reviewTikTok(t.user_id,"rejected")}>رفض</button></div></div>)}{adminTikTok.length===0&&<small>لا توجد طلبات TikTok معلقة.</small>}</div><h3>البلاغات والتقييمات ({adminFeedback.length})</h3><div className="account-list">{adminFeedback.map((f:any)=><div key={f.id}><b>{f.kind==="bug"?"بلاغ خطأ":"تقييم التطبيق"} {f.rating?" · "+f.rating+"/5":""}</b><small>{f.message}</small><div className="admin-actions"><button className="secondary-btn" onClick={()=>reviewFeedback(f.id,"resolved")}>تم الحل</button><button className="secondary-btn" onClick={()=>reviewFeedback(f.id,"closed")}>إغلاق</button></div></div>)}{adminFeedback.length===0&&<small>لا توجد بلاغات مفتوحة.</small>}</div></>} {modal==="login"&&<><div className="eyebrow">YOUR PERSONAL SHELF</div><h2>Welcome to FunkShelf</h2><p>Sign in or create an account to keep your mod history and submit mods.</p><div className="social-login"><button type="button" className="secondary-btn full social-provider google-provider" onClick={()=>signInWithProvider("google")}><span className="social-logo google-logo" aria-hidden="true">G</span><span>متابعة باستخدام Google</span></button><button type="button" className="secondary-btn full social-provider discord-provider" onClick={()=>signInWithProvider("discord")}><svg className="social-logo discord-logo" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.7 5.1A18.4 18.4 0 0 0 15.2 3.7l-.6 1.2a16.7 16.7 0 0 0-5.2 0l-.6-1.2a18.4 18.4 0 0 0-4.5 1.4C1.5 9.3.7 13.4 1.1 17.4a18.5 18.5 0 0 0 5.5 2.8l1.2-2a11.8 11.8 0 0 1-1.9-.9l.5-.4a13.2 13.2 0 0 0 11.2 0l.5.4a11.8 11.8 0 0 1-1.9.9l1.2 2a18.5 18.5 0 0 0 5.5-2.8c.5-4.6-.8-8.7-3.2-12.3ZM8.8 14.8c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Zm6.4 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Z"/></svg><span>متابعة باستخدام Discord</span></button><button type="button" className="secondary-btn full social-provider facebook-provider" onClick={()=>signInWithProvider("facebook")}><span className="social-logo facebook-logo" aria-hidden="true">f</span><span>متابعة باستخدام Facebook</span></button></div><div className="social-divider">أو باستخدام البريد الإلكتروني</div><form onSubmit={signIn}><label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength={8} required/></label><button className="primary-btn full">Sign in</button><button type="button" className="text-btn" onClick={signUp}>Create a new account</button></form></>}
 {modal==="submit"&&<><div className="eyebrow">COMMUNITY SUBMISSION</div><h2>Put it on the shelf.</h2><p>Your mod stays pending until our moderators approve it.</p><form onSubmit={submitMod}><label>Mod title<input name="title" required maxLength={100}/></label><label>Creator name<input name="creator" required maxLength={100}/></label><label>Category<select name="category"><option>Original</option><option>Crossover</option><option>Story</option><option>Horror</option></select></label><label>FNF game version<select name="game_version"><option value="0.8.8">0.8.8 (Stable)</option><option value="0.9-preview">0.9 Preview</option><option value="0.7.0">0.7.x</option><option value="other">Other / specify in description</option></select></label><label>Engine<select name="engine"><option>V-Slice</option><option>Psych Engine</option><option>Other</option></select></label><label>Target platform<select name="platform"><option>Android</option><option>Windows</option><option>Linux</option><option>macOS</option></select></label><label>Description<textarea name="description" required maxLength={2000}/></label><label>Creator-authorized download URL<input name="url" type="url" required/></label><label>Original mod page / source URL<input name="source" type="url" placeholder="GameBanana or creator page"/></label><label>Redistribution permission or license (if known)<input name="license" placeholder="Permission link or license name"/></label><label>Cover image URL (optional)<input name="image" type="url"/></label><button className="primary-btn full">Send for review</button></form></>}
 {(modal==="report"||modal==="rating")&&<><div className="eyebrow">HELP US IMPROVE</div><h2>{modal==="rating"?"Rate FunkShelf":"Report a bug"}</h2><p>{modal==="rating"?"Your feedback helps us make the app better.":"Tell us what went wrong and what you expected to happen."}</p><form onSubmit={e=>sendFeedback(e,modal==="rating"?"rating":"bug")}>{modal==="rating"&&<label>Rating<select name="rating"><option value="5">★★★★★ — Loved it</option><option value="4">★★★★ — Great</option><option value="3">★★★ — It's okay</option><option value="2">★★ — Needs work</option><option value="1">★ — Poor</option></select></label>}<label>Message<textarea name="message" required maxLength={3000}/></label><button className="primary-btn full">Send feedback</button></form></>}
 {modal==="icons"&&<><div className="eyebrow">FUNKSHELF REWARDS</div><h2>متجر الأيقونات</h2><p>كل أيقونة تكلف 5 FS توكن. رصيدك الحالي: <b>{tokenBalance}</b></p><div className="icon-shop-grid">{iconCatalog.map((item:any)=>{const Glyph=iconGlyphs[item.icon_key]??Sparkles;const owned=ownedIcons.includes(item.id);return <article className="shop-icon-card" key={item.id}><div className="shop-icon-art" style={{background:item.gradient}}><Glyph size={34}/><b>FS</b></div><strong>{item.name}</strong><small>{item.description}</small>{owned?<button className="secondary-btn full" onClick={()=>chooseIcon(item.id)}>{selectedIcon===item.id?"الأيقونة الحالية":"اختيار الأيقونة"}</button>:<button className="primary-btn full" onClick={()=>buyIcon(item.id)}><Coins size={15}/> شراء · 5 توكن</button>}</article>})}</div><div className="tiktok-reward"><div><b>مكافأة متابعة المطورين على TikTok</b><p>احصل على 20 توكن بعد التحقق من المتابعة. الحالة: {tiktokStatus==="approved"?"تم التحقق":tiktokStatus==="pending"?"قيد المراجعة":tiktokStatus==="rejected"?"مرفوض":"لم ترسل طلباً"}</p></div><button className="secondary-btn" onClick={()=>setModal("tiktok")}>طلب التحقق</button>{tiktokStatus==="approved"&&<button className="primary-btn" onClick={claimTikTokReward}>استلام 20 توكن</button>}</div></>}
 {modal==="tiktok"&&<><div className="eyebrow">TIKTOK REWARD</div><h2>تحقق من المتابعة</h2><p>تابع حساب المطورين الرسمي على TikTok أولاً، ثم أرسل اسم حسابك ورابط إثبات أو لقطة شاشة. سيُراجع الطلب قبل منح 20 توكن.</p><a className="secondary-btn full" href="https://www.tiktok.com/@theattackers7?_r=1&_t=ZS-9C2UUCcepHA" target="_blank" rel="noopener noreferrer">فتح حساب FunkShelf الرسمي على TikTok ↗</a><form onSubmit={submitTikTok}><label>اسم مستخدم TikTok<input value={tiktokName} onChange={e=>setTiktokName(e.target.value)} placeholder="@username" required/></label><label>رابط الإثبات (اختياري)<input value={tiktokProof} onChange={e=>setTiktokProof(e.target.value)} placeholder="رابط صورة الإثبات"/></label><label>أو ارفع لقطة شاشة من هاتفك<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>setTiktokProofFile(e.target.files?.[0]??null)}/></label><button className="primary-btn full">إرسال للمراجعة</button></form></>}
 {modal==="history"&&<><div className="eyebrow">YOUR ACCOUNT</div><h2>Your shelf.</h2><p>{user?.email}</p><p>رصيدك: <b>{tokenBalance} FS</b></p><p>تحصل على +2 توكن عند أول دخول لك كل يوم.</p><h3>المفضلة ({favorites.length})</h3><div className="account-list">{mods.filter(m=>favorites.includes(m.id)).map(m=><div key={m.id}><b>{m.title}</b><button className="text-btn" onClick={()=>toggleFavorite(m.id)}>إزالة</button></div>)}{favorites.length===0&&<small>لم تضف أي مود إلى المفضلة بعد.</small>}</div><h3>سجل التنزيلات</h3><div className="account-list">{downloadHistory.map((h:any)=><div key={h.id}><b>{h.mods?.title??"مود محذوف من المكتبة"}</b><small>{new Date(h.clicked_at).toLocaleString()}</small></div>)}{downloadHistory.length===0&&<small>لا توجد تنزيلات مسجلة حتى الآن.</small>}</div><h3>طلباتي ومراجعتها</h3><div className="account-list">{mySubmissions.map((s:any)=><div key={s.id}><b>{s.title}</b><small>الحالة: {s.status==="pending"?"قيد المراجعة":s.status==="approved"?"تمت الموافقة":s.status==="rejected"?"مرفوض":"مطلوب تعديل"}</small>{s.moderator_note&&<small>ملاحظة المشرف: {s.moderator_note}</small>}</div>)}{mySubmissions.length===0&&<small>لم ترسل أي مود بعد.</small>}</div><button className="secondary-btn full" onClick={async()=>{await supabase?.auth.signOut();setUser(null);setModal(null);}}> <LogOut size={16}/> Sign out</button></>}
 </section></div>}</div>
}