import { useEffect, useState } from "react";

type Props = { client: any; mode: "settings" | "challenge"; language?: "ar" | "en"; onComplete: () => void; onNotice: (message: string) => void };

export default function AuthSecurity({ client, mode, language="ar", onComplete, onNotice }: Props) { const tx=(ar:string,en:string)=>language==="ar"?ar:en;
  const [factors, setFactors] = useState<any[]>([]);
  const [factorId, setFactorId] = useState("");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  async function refreshFactors() {
    try{
      const { data, error } = await client.auth.mfa.listFactors();
      if (error) throw error;
      const verified = (data?.totp ?? []).filter((factor: any) => factor.status === "verified");
      setFactors(verified);
      if (!factorId && verified[0]) setFactorId(verified[0].id);
    }catch(error){onNotice(tx("تعذر تحميل المصادقة الثنائية: ","Could not load two-factor authentication: ")+(error instanceof Error?error.message:"Unknown error"));}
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
      onNotice(tx("تعذر بدء إعداد المصادقة الثنائية: ","Could not start two-factor authentication setup: ") + (error instanceof Error ? error.message : "خطأ"));
    } finally { setBusy(false); }
  }

  async function verifySetup() {
    if (!setup || !/^\d{6}$/.test(code)) { onNotice(tx("أدخل الرمز المكوّن من 6 أرقام.","Enter the 6-digit code.")); return; }
    setBusy(true);
    try {
      const { data: challenge, error: challengeError } = await client.auth.mfa.challenge({ factorId: setup.id });
      if (challengeError) throw challengeError;
      const { error } = await client.auth.mfa.verify({ factorId: setup.id, challengeId: challenge.id, code });
      if (error) throw error;
      const { data: assurance, error: assuranceError } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
      if (assuranceError) throw assuranceError;
      if (assurance.currentLevel !== "aal2") throw new Error(tx("لم يتم تأكيد مستوى المصادقة الثاني.","The second authentication level was not confirmed."));
      setSetup(null); setCode(""); await refreshFactors();
      onNotice(tx("تم تفعيل المصادقة الثنائية بنجاح.","Two-factor authentication enabled successfully."));
    } catch (error) { onNotice(tx("لم يتم قبول الرمز: ","The code was not accepted: ") + (error instanceof Error ? error.message : "خطأ")); }
    finally { setBusy(false); }
  }

  async function verifyLogin() {
    if (!factorId || !/^\d{6}$/.test(code)) { onNotice(tx("أدخل الرمز المكوّن من 6 أرقام.","Enter the 6-digit code.")); return; }
    setBusy(true);
    try {
      const { data: challenge, error: challengeError } = await client.auth.mfa.challenge({ factorId });
      if (challengeError) throw challengeError;
      const { error } = await client.auth.mfa.verify({ factorId, challengeId: challenge.id, code });
      if (error) throw error;
      const { data: assurance, error: assuranceError } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
      if (assuranceError) throw assuranceError;
      if (assurance.currentLevel !== "aal2") throw new Error(tx("لم يكتمل التحقق بالمستوى الثاني.","Second-level verification was not completed."));
      onNotice(tx("تم التحقق من هويتك بنجاح.","Your identity was verified successfully.")); onComplete();
    } catch (error) { onNotice(tx("رمز التحقق غير صحيح أو انتهت صلاحيته: ","The verification code is incorrect or has expired: ") + (error instanceof Error ? error.message : "خطأ")); }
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
      onNotice(tx("تم إلغاء إعداد المصادقة الثنائية.","Two-factor authentication setup cancelled."));
    } catch (error) {
      onNotice(tx("تعذر إلغاء إعداد المصادقة: ","Could not cancel setup: ") + (error instanceof Error ? error.message : "خطأ"));
    } finally { setBusy(false); }
  }

  async function removeFactor(id: string) {
    if (!window.confirm(factors.length <= 1 ? tx("هل تريد تعطيل المصادقة الثنائية لهذا الحساب؟","Disable two-factor authentication for this account?") : tx("هل تريد إزالة وسيلة المصادقة هذه؟","Remove this authentication method?"))) return;
    setBusy(true);
    try{
      const { error } = await client.auth.mfa.unenroll({ factorId: id });
      if (error) throw error;
      const {error:refreshError}=await client.auth.refreshSession();
      if(refreshError)throw refreshError;
      await refreshFactors();
      onNotice(tx("تمت إزالة وسيلة المصادقة.","Authentication method removed."));
    }catch(error){onNotice(tx("تعذر إزالة وسيلة المصادقة: ","Could not remove authentication method: ")+(error instanceof Error?error.message:"Unknown error"));}
    finally{setBusy(false);}
  }

  if (mode === "challenge") return <div className="auth-security-panel" dir={language==="ar"?"rtl":"ltr"}>
    <div className="eyebrow">{tx("المصادقة الثنائية","TWO-FACTOR AUTHENTICATION")}</div><h2>{tx("تحقق من هويتك","Verify your identity")}</h2>
    <p>{tx("افتح تطبيق المصادقة وأدخل الرمز الحالي المكوّن من 6 أرقام لإكمال تسجيل الدخول.","Open your authenticator app and enter the current 6-digit code to complete sign-in.")}</p>
    {factors.length > 1 && <label>{tx("وسيلة المصادقة","Authenticator")}<select value={factorId} onChange={e => setFactorId(e.target.value)}>{factors.map(f => <option key={f.id} value={f.id}>{f.friendly_name || "Authenticator"}</option>)}</select></label>}
    <label>{tx("رمز التحقق","Verification code")}<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" /></label>
    <button className="primary-btn full" disabled={busy || code.length !== 6} onClick={verifyLogin}>{busy ? tx("جارٍ التحقق...","Verifying...") : tx("تأكيد الرمز","Verify code")}</button>
  </div>;

  return <div className="auth-security-panel" dir={language==="ar"?"rtl":"ltr"}>
    <div className="eyebrow">{tx("أمان الحساب","ACCOUNT SECURITY")}</div><h2>{tx("المصادقة الثنائية","Two-factor authentication")}</h2>
    <p>{tx("استخدم تطبيقاً مثل Google Authenticator أو Microsoft Authenticator لإنشاء رمز متغير من 6 أرقام.","Use an app such as Google Authenticator or Microsoft Authenticator to generate a rotating 6-digit code.")}</p>
    {setup ? <div className="account-list">
      <b>{tx("1. أضف FunkShelf إلى تطبيق المصادقة","1. Add FunkShelf to your authenticator app")}</b>
      <img alt={tx("رمز QR لإعداد المصادقة الثنائية","QR code for two-factor authentication setup")} style={{display:"block",width:190,maxWidth:"100%",margin:"12px auto",background:"#fff",padding:10,borderRadius:12}} src={setup.totp.qr_code} />
      <label>{tx("أو أدخل المفتاح يدوياً","Or enter the key manually")}<input readOnly value={setup.totp.secret} onFocus={e=>e.currentTarget.select()} /></label>
      <b>{tx("2. أدخل الرمز الظاهر في التطبيق","2. Enter the code shown in the app")}</b>
      <label>{tx("رمز من 6 أرقام","6-digit code")}<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="000000" /></label>
      <button className="primary-btn full" disabled={busy || code.length!==6} onClick={verifySetup}>{tx("تفعيل المصادقة الثنائية","Enable two-factor authentication")}</button>
      <button className="secondary-btn full" disabled={busy} onClick={cancelSetup}>{tx("إلغاء الإعداد","Cancel setup")}</button>
    </div> : <>
      <div className="account-list"><b>{tx("وسائل المصادقة المفعّلة","Enabled authenticators")}</b>
        {factors.map(f=><div key={f.id}><b>{f.friendly_name || "Authenticator"}</b><small>{tx("تطبيق مصادقة · TOTP","Authenticator app · TOTP")}</small><button className="text-btn" disabled={busy} onClick={()=>removeFactor(f.id)}>{factors.length===1?tx("تعطيل المصادقة الثنائية","Disable two-factor authentication"):tx("إزالة","Remove")}</button></div>)}
        {factors.length===0&&<small>{tx("المصادقة الثنائية غير مفعّلة حالياً.","Two-factor authentication is currently disabled.")}</small>}
      </div>
      <button className="primary-btn full" disabled={busy} onClick={beginSetup}>{tx("إضافة تطبيق مصادقة","Add authenticator app")}</button>
      {factors.length>0&&<p className="launcher-note">{tx("للاحتياط عند فقدان الهاتف، أضف تطبيق مصادقة ثانياً على جهاز آخر واحفظه في مكان آمن.","For backup in case you lose your phone, add a second authenticator on another device and keep it safe.")}</p>}
    </>}
  </div>;
}
