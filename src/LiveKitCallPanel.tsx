import { useCallback, useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Room, RoomEvent, Track, type Participant, type TrackPublication } from "livekit-client";
import { Phone, PhoneOff, Mic, MicOff, Video, VideoOff, MonitorUp, MonitorOff, Users, X } from "lucide-react";

type Target = { friendId?: string; groupId?: string; label: string };
type Props = { client: SupabaseClient | null; target: Target; initialMode?: "audio" | "video"; isIncoming?: boolean; inviteId?: string; language: "ar" | "en"; onClose: () => void; onNotice: (message: string) => void };

function RemoteAudio({ participant }: { participant: Participant }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const element = audioRef.current;
    if (!element) return;
    element.autoplay = true;
    element.muted = false;
    element.volume = 1;
    const attached: ReturnType<NonNullable<TrackPublication["track"]>["attach"]>[] = [];
    for (const publication of participant.audioTrackPublications.values()) {
      if (publication.source !== Track.Source.Microphone || !publication.track) continue;
      const track = publication.track;
      track.attach(element);
      attached.push(element);
      void element.play().catch((error) => console.warn("Remote call audio playback needs a user gesture:", error));
    }
    return () => {
      for (const element of attached) {
        for (const publication of participant.audioTrackPublications.values()) {
          if (publication.track) publication.track.detach(element);
        }
      }
    };
  }, [participant]);
  return <audio ref={audioRef} autoPlay playsInline />;
}

function MediaTile({ participant, local = false, cameraOn = true }: { participant: Participant; local?: boolean; cameraOn?: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hasVideo, setHasVideo] = useState(false);
  useEffect(() => {
    const element = videoRef.current;
    if (!element) return;
    const publications = Array.from(participant.videoTrackPublications.values());
    const publication = publications.find((item: TrackPublication) => item.track && (item.source === Track.Source.Camera || item.source === Track.Source.ScreenShare));
    const track = publication?.track;
    if (track && cameraOn) {
      track.attach(element);
      setHasVideo(true);
      return () => { track.detach(element); setHasVideo(false); };
    }
    setHasVideo(false);
  }, [participant, cameraOn]);
  return <div className="fs-call-tile">
    <video ref={videoRef} autoPlay playsInline muted={local} className={hasVideo ? "visible" : "hidden"} />
    {!hasVideo && <div className="fs-call-avatar"><Users size={28}/></div>}
    <small>{local ? "أنت" : participant.identity}</small>
  </div>;
}

export default function LiveKitCallPanel({ client, target, initialMode, isIncoming = false, inviteId, language, onClose, onNotice }: Props) {
  const ar = language === "ar";
  const [room, setRoom] = useState<Room | null>(null);
  const [status, setStatus] = useState<"idle" | "connecting" | "connected" | "error">("idle");
  const [error, setError] = useState("");
  const [muted, setMuted] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [screenShareBusy, setScreenShareBusy] = useState(false);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [trackRevision, setTrackRevision] = useState(0);
  const roomRef = useRef<Room | null>(null);
  const inviteRef = useRef<string | null>(inviteId ?? null);
  const ringbackContextRef = useRef<AudioContext | null>(null);
  const ringbackIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [ringingBack, setRingingBack] = useState(false);
  const stopRingback = useCallback(() => {
    if (ringbackIntervalRef.current) clearInterval(ringbackIntervalRef.current);
    ringbackIntervalRef.current = null;
    setRingingBack(false);
    const context = ringbackContextRef.current;
    ringbackContextRef.current = null;
    if (context && context.state !== "closed") void context.close().catch(() => {});
  }, []);
  const startRingback = useCallback(() => {
    if (isIncoming || !target.friendId || ringbackIntervalRef.current) return;
    try {
      const context = new AudioContext();
      ringbackContextRef.current = context;
      const playBurst = () => {
        if (context.state === "closed") return;
        const now = context.currentTime;
        [440, 480].forEach((frequency) => {
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          oscillator.type = "sine";
          oscillator.frequency.value = frequency;
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.exponentialRampToValueAtTime(0.045, now + 0.06);
          gain.gain.setValueAtTime(0.045, now + 1.65);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.85);
          oscillator.connect(gain);
          gain.connect(context.destination);
          oscillator.start(now);
          oscillator.stop(now + 1.9);
        });
      };
      void context.resume().then(() => {
        if (context.state !== "running") return;
        setRingingBack(true);
        playBurst();
        ringbackIntervalRef.current = setInterval(playBurst, 6000);
      }).catch((error) => console.warn("Outgoing call ringback could not start", error));
    } catch (error) {
      console.warn("Outgoing call ringback could not start", error);
    }
  }, [isIncoming, target.friendId]);
  const t = (a: string, b: string) => ar ? a : b;

  const cleanup = useCallback(async () => {
    stopRingback();
    const current = roomRef.current;
    roomRef.current = null;
    setRoom(null);
    if (current) {try{await current.disconnect();}catch(error){onNotice(t("تعذر إغلاق الاتصال بالكامل.","Could not fully close the connection."));}}
    if(inviteRef.current&&client){const id=inviteRef.current;inviteRef.current=null;try{const {error}=await client.from("call_invitations").update({status:"ended"}).eq("id",id).in("status",["ringing","accepted"]);if(error)throw error;}catch(error){onNotice(t("تعذر تحديث حالة المكالمة.","Could not update call status."));}}
    setParticipants([]);
    setStatus("idle");
  }, [stopRingback, client, onNotice]);

  useEffect(() => () => { stopRingback(); void roomRef.current?.disconnect(); }, [stopRingback]);

  const startCall = async (callMode: "audio" | "video") => {
    if (!client || status === "connecting" || status === "connected") return;
    setStatus("connecting");
    setError("");
    if (!isIncoming && target.friendId) startRingback();
    try {
      if(target.friendId&&!isIncoming){
        const {data:invite,error:inviteError}=await client.from("call_invitations").insert({caller_id:(await client.auth.getUser()).data.user?.id,callee_id:target.friendId,call_type:callMode}).select("id").single();
        if(inviteError||!invite){throw inviteError||new Error("Could not create call invitation");}
        inviteRef.current=invite.id;
        void client.functions.invoke("send-push-notification",{body:{kind:"call_invitation",call_id:invite.id}}).then(({data:pushData,error:pushError})=>{if(pushError||pushData?.error||Number(pushData?.failed??0)>0)console.warn("Incoming call notification delivery was incomplete",pushError?.message??pushData);});
      }
      const body = target.groupId ? { group_id: target.groupId } : { friend_id: target.friendId };
      const { data, error: tokenError } = await client.functions.invoke("livekit-token", { body });
      if (tokenError) throw tokenError;
      if (!data?.token || !data?.serverUrl) throw new Error(data?.error || "تعذر الحصول على رمز المكالمة");
      const nextRoom = new Room({ adaptiveStream: true, dynacast: true });
      roomRef.current = nextRoom;
      const refresh = () => { setParticipants([nextRoom.localParticipant, ...Array.from(nextRoom.remoteParticipants.values())]); setTrackRevision(value => value + 1); };
      nextRoom.on(RoomEvent.ParticipantConnected, () => { stopRingback(); refresh(); });
      nextRoom.on(RoomEvent.ParticipantDisconnected, refresh);
      nextRoom.on(RoomEvent.TrackSubscribed, refresh);
      nextRoom.on(RoomEvent.TrackUnsubscribed, refresh);
      nextRoom.on(RoomEvent.LocalTrackPublished, refresh);
      nextRoom.on(RoomEvent.LocalTrackUnpublished, refresh);
      nextRoom.on(RoomEvent.Disconnected, () => { setStatus("idle"); setRoom(null); setParticipants([]); });
      await nextRoom.connect(data.serverUrl, data.token);
      // Request microphone permission explicitly before publishing, then verify
      // that LiveKit actually published a microphone track.
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(t("هذا الجهاز لا يتيح الوصول إلى الميكروفون من التطبيق.", "This device does not expose microphone access to the app."));
      }
      const permissionStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      permissionStream.getTracks().forEach((track) => track.stop());
      await nextRoom.localParticipant.setMicrophoneEnabled(true);
      const microphonePublished = Array.from(nextRoom.localParticipant.audioTrackPublications.values())
        .some((publication) => publication.source === Track.Source.Microphone && publication.track && publication.track.isMuted === false);
      if (!microphonePublished) {
        throw new Error(t("لم يتم تشغيل الميكروفون. تحقق من إذن الميكروفون ثم أعد المحاولة.", "The microphone did not start. Check microphone permission and try again."));
      }
      if (callMode === "video") {
        await nextRoom.localParticipant.setCameraEnabled(true);
        setCameraOn(true);
      }
      setRoom(nextRoom);
      setParticipants([nextRoom.localParticipant, ...Array.from(nextRoom.remoteParticipants.values())]);
      setStatus("connected");
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      stopRingback();
      setError(message);
      setStatus("error");
      const failedRoom=roomRef.current;roomRef.current=null;if(failedRoom){try{await failedRoom.disconnect();}catch{}}
      if(inviteRef.current&&client){const id=inviteRef.current;inviteRef.current=null;try{await client.from("call_invitations").update({status:isIncoming?"ended":"cancelled"}).eq("id",id).eq("status",isIncoming?"accepted":"ringing");}catch{}}
    }
  };

  useEffect(() => {
    if (initialMode && status === "idle") void startCall(initialMode);
  }, [initialMode]);

  const toggleMic = async () => {
    if (!room) return;
    const next = !muted;
    try{await room.localParticipant.setMicrophoneEnabled(!next);setMuted(next);}catch(error){onNotice(t("تعذر تغيير حالة الميكروفون. تحقق من إذن الميكروفون.","Could not change microphone state. Check microphone permission."));}
  };
  const toggleCamera = async () => {
    if (!room) return;
    const next = !cameraOn;
    try{await room.localParticipant.setCameraEnabled(next);setCameraOn(next);}catch(error){onNotice(t("تعذر تغيير حالة الكاميرا. تحقق من إذن الكاميرا.","Could not change camera state. Check camera permission."));}
  };
  const toggleScreen = async () => {
    if (!room || screenShareBusy) return;
    const next = !sharing;
    if (next && typeof navigator !== "undefined" && !navigator.mediaDevices?.getDisplayMedia) {
      onNotice(t(
        "هذا الإصدار من FunkShelf لا يستطيع التقاط شاشة أندرويد من داخل التطبيق بعد. جرّب نسخة المتصفح المدعومة؛ دعم أندرويد الأصلي يحتاج إضافة MediaProjection.",
        "This FunkShelf build cannot capture the Android screen from inside the app yet. Try a supported browser build; native Android sharing needs a MediaProjection bridge."
      ));
      return;
    }
    setScreenShareBusy(true);
    try {
      await room.localParticipant.setScreenShareEnabled(next);
      setSharing(next);
      setTrackRevision(value => value + 1);
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      onNotice(next
        ? t("لم تبدأ مشاركة الشاشة. اسمح بالتقاط الشاشة من نافذة أندرويد ثم أعد المحاولة: ", "Screen sharing did not start. Approve Android's screen-capture prompt and try again: ") + message
        : t("تعذر إيقاف مشاركة الشاشة: ", "Could not stop screen sharing: ") + message);
    } finally {
      setScreenShareBusy(false);
    }
  };
  const endCall = async () => { try{await cleanup();}finally{onClose();} };

  return <div className="fs-call-backdrop" role="dialog" aria-modal="true" aria-label={t("المكالمة","Call")}>
    <section className="fs-call-panel">
      <header><div><b>{target.label}</b><small>{status === "connected" ? t("متصل","Connected") : status === "connecting" ? t("جارٍ الاتصال...","Connecting...") : t("مكالمة FunkShelf","FunkShelf call")}</small></div><button type="button" onClick={endCall} aria-label={t("إغلاق","Close")}><X size={20}/></button></header>
      {status === "idle" && <div className="fs-call-start"><div className="fs-call-logo"><PhoneOff size={30}/></div><b>{t("ابدأ مكالمتك","Start your call")}</b><p>{t("اختر مكالمة صوتية أو مكالمة فيديو.","Choose an audio or video call.")}</p><button type="button" onClick={() => void startCall("audio")}><Mic size={18}/>{t("مكالمة صوتية","Voice call")}</button><button type="button" onClick={() => void startCall("video")}><Video size={18}/>{t("مكالمة فيديو","Video call")}</button></div>}
      {status === "connecting" && <div className="fs-call-state">{t("جارٍ الاتصال بغرفة المكالمة...","Connecting to call room...")}</div>}
      {status === "error" && <div className="fs-call-state fs-call-error"><p>{error}</p><button type="button" onClick={() => setStatus("idle")}>{t("حاول مجدداً","Try again")}</button></div>}
      {status === "connected" && <>{ringingBack && participants.filter((participant) => participant !== room?.localParticipant).length === 0 && <div className="fs-call-ringing"><span><Phone size={18}/></span><b>{t("يرنّ لدى الطرف الآخر...","Ringing the other person...")}</b><small>{t("بانتظار الرد","Waiting for an answer")}</small></div>}<div className="fs-call-grid">{participants.map((participant) => <><MediaTile key={participant.identity + "-" + trackRevision} participant={participant} local={participant === room?.localParticipant} cameraOn={participant === room?.localParticipant ? cameraOn : true}/>{participant !== room?.localParticipant && <RemoteAudio key={"audio-" + participant.identity + "-" + trackRevision} participant={participant}/>}</>)}</div><div className="fs-call-controls">
        <button type="button" onClick={() => void toggleMic()} title={muted ? t("تشغيل الميكروفون","Unmute") : t("كتم الميكروفون","Mute")}>{muted ? <MicOff/> : <Mic/>}</button>
        <button type="button" onClick={() => void toggleCamera()} title={cameraOn ? t("إيقاف الكاميرا","Turn camera off") : t("تشغيل الكاميرا","Turn camera on")}>{cameraOn ? <VideoOff/> : <Video/>}</button>
        <button type="button" onClick={() => void toggleScreen()} disabled={screenShareBusy} aria-busy={screenShareBusy} title={screenShareBusy ? t("جارٍ تجهيز مشاركة الشاشة","Preparing screen share") : sharing ? t("إيقاف مشاركة الشاشة","Stop screen share") : t("مشاركة الشاشة","Share screen")}>{sharing ? <MonitorOff/> : <MonitorUp/>}</button>
        <button type="button" className="danger" onClick={() => void endCall()} title={t("إنهاء المكالمة","End call")}><PhoneOff/></button>
      </div></>}
      <footer>{t("تحتاج المكالمة إلى اتصال إنترنت وإذن الميكروفون/الكاميرا.","Calls require internet and microphone/camera permission.")}</footer>
    </section>
    <style>{`.fs-call-ringing{display:flex;align-items:center;justify-content:center;flex-direction:column;gap:8px;padding:22px 14px 8px;text-align:center;color:#d9f4ff}.fs-call-ringing small{color:#91a9bd;font-size:11px}.fs-call-ringing span{display:grid;place-items:center;width:48px;height:48px;border-radius:50%;background:#0d4262;color:#70dcff;box-shadow:0 0 0 0 #25b9f455;animation:fs-call-pulse 1.6s infinite}@keyframes fs-call-pulse{70%{box-shadow:0 0 0 16px #25b9f400}100%{box-shadow:0 0 0 0 #25b9f400}}.fs-call-backdrop{position:fixed;inset:0;z-index:10050;display:grid;place-items:center;padding:14px;background:#020611eF}.fs-call-panel{width:min(100%,620px);max-height:92dvh;overflow:auto;border:1px solid #29445e;border-radius:22px;background:linear-gradient(145deg,#0b1624,#080d16);color:#eff7ff;box-shadow:0 20px 70px #000a}.fs-call-panel header{display:flex;align-items:center;justify-content:space-between;padding:16px;border-bottom:1px solid #ffffff16}.fs-call-panel header div{display:flex;flex-direction:column;gap:4px}.fs-call-panel header small,.fs-call-panel footer{color:#9eb4c9;font-size:11px}.fs-call-panel header button,.fs-call-controls button{display:grid;place-items:center;width:42px;height:42px;border:1px solid #ffffff20;border-radius:50%;background:#142538;color:#e9f5ff}.fs-call-start{display:flex;align-items:center;flex-direction:column;gap:12px;padding:28px 18px}.fs-call-logo{display:grid;place-items:center;width:76px;height:76px;border-radius:50%;background:#123c59;color:#66d7ff}.fs-call-start p{margin:0;color:#a8bbce;font-size:13px;text-align:center}.fs-call-start>button,.fs-call-state button{display:flex;align-items:center;justify-content:center;gap:9px;width:min(100%,280px);min-height:46px;border:1px solid #258ec4;border-radius:14px;background:linear-gradient(120deg,#087eae,#2359bd);color:white;font-weight:800}.fs-call-state{padding:32px 18px;text-align:center}.fs-call-error{color:#ff9ba9;overflow-wrap:anywhere}.fs-call-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:9px;padding:12px}.fs-call-tile{position:relative;display:grid;place-items:center;min-height:190px;overflow:hidden;border:1px solid #28445c;border-radius:16px;background:#101e2d}.fs-call-tile video{width:100%;height:100%;min-height:190px;object-fit:cover}.fs-call-tile video.hidden{display:none}.fs-call-tile small{position:absolute;bottom:8px;left:8px;right:8px;padding:5px 8px;border-radius:8px;background:#0009;color:white;overflow:hidden;text-overflow:ellipsis}.fs-call-avatar{color:#65cfff}.fs-call-controls{display:flex;justify-content:center;flex-wrap:wrap;gap:12px;padding:12px}.fs-call-controls button{width:52px;height:52px}.fs-call-controls button.danger{background:#a8203a;border-color:#ed536a}.fs-call-panel footer{padding:10px 16px 16px;text-align:center}`}</style>
  </div>;
}
