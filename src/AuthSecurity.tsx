import { useEffect, useState } from "react";

type Props = { client: any; mode: "settings" | "challenge"; onComplete: () => void; onNotice: (message: string) => void };

export default function AuthSecurity({ client, mode, onComplete, onNotice }: Props) {
  const [factors, setFactors] = useState<any[]>([]);
  const [factorId, setFactorId] = useState("");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  async function refreshFactors() {
    const { data, error } = await client.auth.mfa.listFactors();
    if (error) { onNotice("تعذر تحميل المصادقة الثنائية: " + error.message); return; }
    const verified = (data?.totp ?? []).filter((factor: any) => factor.status === "verified");
    setFactors(verified);
    if (!factorId && verified[0]) setFactorId(verified[0].id);
  }

  useEffect(() => { void refreshFactors(); }, []);

  async function beginSetup() {
    setBusy(true);
    try {
      const { data, error } = await client.auth.mfa.enroll({ factorType: "totp", friendlyName: "FunkShelf Authenticator" });
      if (error) throw error;
      setSetup(data);
      setFactorId(data.id);
      setCode("");
    } catch (error) {
      onNotice("تعذر بدء إعداد المصادقة الثنائية: " + (error instanceof Error ? error.message : "خطأ"));
    } finally { setBusy(false); }
  }

  async function verifySetup() {
    if (!setup || !/^\d{6}$/.test(code)) { onNotice("أدخل الرمز المكوّن من 6 أرقام."); return; }
    setBusy(true);
    try {
      const { data: challenge, error: challengeError } = await client.auth.mfa.challenge({ factorId: setup.id });
      if (challengeError) throw challengeError;
      const { error } = await client.auth.mfa.verify({ factorId: setup.id, challengeId: challenge.id, code });
      if (error) throw error;
      const { data: assurance, error: assuranceError } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
      if (assuranceError) throw assuranceError;
      if (assurance.currentLevel !== "aal2") throw new Error("لم يتم تأكيد مستوى المصادقة الثاني.");
      setSetup(null); setCode(""); await refreshFactors();
      onNotice("تم تفعيل المصادقة الثنائية بنجاح.");
    } catch (error) { onNotice("لم يتم قبول الرمز: " + (error instanceof Error ? error.message : "خطأ")); }
    finally { setBusy(false); }
  }

  async function verifyLogin() {
    if (!factorId || !/^\d{6}$/.test(code)) { onNotice("أدخل الرمز المكوّن من 6 أرقام."); return; }
    setBusy(true);
    try {
      const { data: challenge, error: challengeError } = await client.auth.mfa.challenge({ factorId });
      if (challengeError) throw challengeError;
      const { error } = await client.auth.mfa.verify({ factorId, challengeId: challenge.id, code });
      if (error) throw error;
      const { data: assurance, error: assuranceError } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
      if (assuranceError) throw assuranceError;
      if (assurance.currentLevel !== "aal2") throw new Error("لم يكتمل التحقق بالمستوى الثاني.");
      onNotice("تم التحقق من هويتك بنجاح."); onComplete();
    } catch (error) { onNotice("رمز التحقق غير صحيح أو انتهت صلاحيته: " + (error instanceof Error ? error.message : "خطأ")); }
    finally { setBusy(false); }
  }

  async function cancelSetup() {
    if (!setup?.id) { setSetup(null); setCode(""); return; }
    setBusy(true);
    try {
      const { error } = await client.auth.mfa.unenroll({ factorId: setup.id });
      if (error) throw error;
      setSetup(null); setCode("");
      await refreshFactors();
      onNotice("تم إلغاء إعداد المصادقة الثنائية.");
    } catch (error) {
      onNotice("تعذر إلغاء إعداد المصادقة: " + (error instanceof Error ? error.message : "خطأ"));
    } finally { setBusy(false); }
  }

  async function removeFactor(id: string) {
    if (!window.confirm(factors.length <= 1 ? "هل تريد تعطيل المصادقة الثنائية لهذا الحساب؟" : "هل تريد إزالة وسيلة المصادقة هذه؟")) return;
    setBusy(true);
    const { error } = await client.auth.mfa.unenroll({ factorId: id });
    setBusy(false);
    if (error) { onNotice("تعذر إزالة وسيلة المصادقة: " + error.message); return; }
    await client.auth.refreshSession(); await refreshFactors(); onNotice("تمت إزالة وسيلة المصادقة.");
  }

  if (mode === "challenge") return <div className="auth-security-panel" dir="rtl">
    <div className="eyebrow">TWO-FACTOR AUTHENTICATION</div><h2>تحقق من هويتك</h2>
    <p>افتح تطبيق المصادقة وأدخل الرمز الحالي المكوّن من 6 أرقام لإكمال تسجيل الدخول.</p>
    {factors.length > 1 && <label>وسيلة المصادقة<select value={factorId} onChange={e => setFactorId(e.target.value)}>{factors.map(f => <option key={f.id} value={f.id}>{f.friendly_name || "Authenticator"}</option>)}</select></label>}
    <label>رمز التحقق<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" /></label>
    <button className="primary-btn full" disabled={busy || code.length !== 6} onClick={verifyLogin}>{busy ? "جارٍ التحقق..." : "تأكيد الرمز"}</button>
  </div>;

  return <div className="auth-security-panel" dir="rtl">
    <div className="eyebrow">ACCOUNT SECURITY</div><h2>المصادقة الثنائية</h2>
    <p>استخدم تطبيقاً مثل Google Authenticator أو Microsoft Authenticator لإنشاء رمز متغير من 6 أرقام.</p>
    {setup ? <div className="account-list">
      <b>1. أضف FunkShelf إلى تطبيق المصادقة</b>
      <img alt="رمز QR لإعداد المصادقة الثنائية" style={{display:"block",width:190,maxWidth:"100%",margin:"12px auto",background:"#fff",padding:10,borderRadius:12}} src={setup.totp.qr_code} />
      <label>أو أدخل المفتاح يدوياً<input readOnly value={setup.totp.secret} onFocus={e=>e.currentTarget.select()} /></label>
      <b>2. أدخل الرمز الظاهر في التطبيق</b>
      <label>رمز من 6 أرقام<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="000000" /></label>
      <button className="primary-btn full" disabled={busy || code.length!==6} onClick={verifySetup}>تفعيل المصادقة الثنائية</button>
      <button className="secondary-btn full" disabled={busy} onClick={cancelSetup}>إلغاء الإعداد</button>
    </div> : <>
      <div className="account-list"><b>وسائل المصادقة المفعّلة</b>
        {factors.map(f=><div key={f.id}><b>{f.friendly_name || "Authenticator"}</b><small>تطبيق مصادقة · TOTP</small><button className="text-btn" disabled={busy} onClick={()=>removeFactor(f.id)}>{factors.length===1?"تعطيل المصادقة الثنائية":"إزالة"}</button></div>)}
        {factors.length===0&&<small>المصادقة الثنائية غير مفعّلة حالياً.</small>}
      </div>
      <button className="primary-btn full" disabled={busy} onClick={beginSetup}>إضافة تطبيق مصادقة</button>
      {factors.length>0&&<p className="launcher-note">للاحتياط عند فقدان الهاتف، أضف تطبيق مصادقة ثانياً على جهاز آخر واحفظه في مكان آمن.</p>}
    </>}
  </div>;
}
