"use client"
import { useId, useState } from "react"
import { ArrowUpRight, CheckCircle2 } from "lucide-react"
import { validateMpesaPhone } from "@/lib/store/cart"
import { useLang } from "@/lib/i18n"
export default function EnquiryForm({ product = "M2M", title }: { product?: string; title?: string }) {
  const lang = useLang(), sw = lang === "sw"
  const [error, setError] = useState(""), [done, setDone] = useState(false), [busy, setBusy] = useState(false)
  const [invalidPhone, setInvalidPhone] = useState(false)
  const [planType, setPlanType] = useState(product)
  const [invalidEmail, setInvalidEmail] = useState(false)
  const isKulima = planType === "M-KULIMA"
  const errorId = useId()
  return <section className="enquiry-section" id="enquire"><div className="site-wrap enquiry-layout"><div><span className="eyebrow">{sw ? "TUANZE" : "YOUR NEXT STEP"}</span><h2>{(title || (sw ? "Tuambie unachohitaji." : "Good things start\nwith a conversation.")).replaceAll("\\n", "\n")}</h2><p>{sw ? "Timu yetu itakusaidia kuchagua suluhisho linalokufaa." : "Tell us what you need. Our team will help you find the right solution for your home, business or cooperative."}</p><a className="text-link" href="tel:+255753221868">+255 753 221 868 <ArrowUpRight size={18} /></a></div>
    {done ? <div className="enquiry-form success-panel" role="status"><CheckCircle2 size={38} /><h3>{sw ? "Tumepokea ombi lako." : "You’re on our list."}</h3><p>{isKulima ? (sw ? "Ombi lako limehifadhiwa. Timu ya M-Kulima itakujibu kwa barua pepe uliyotoa na itawasiliana nawe." : "Your enquiry has been saved. The M-Kulima team will reply to the email address you provided and contact you.") : (sw ? "Timu ya MEMA itawasiliana nawe." : "Your enquiry has been saved. The MEMA team will contact you.")}</p><button className="site-button outline" onClick={() => setDone(false)}>{sw ? "Tuma ombi lingine" : "Send another enquiry"}</button></div> :
    <form className="enquiry-form" onSubmit={async e => {
      e.preventDefault(); setError(""); setInvalidPhone(false); setInvalidEmail(false)
      const data = new FormData(e.currentTarget)
      const check = validateMpesaPhone(String(data.get("phone")))
      if (!check.valid) { setInvalidPhone(true); setError(sw ? "Weka namba sahihi ya simu ya Tanzania." : check.error || "Enter a valid Tanzanian mobile number."); (e.currentTarget.elements.namedItem("phone") as HTMLInputElement)?.focus(); return }
      if (isKulima && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.get("email") || "").trim())) { setInvalidEmail(true); setError(sw ? "Weka barua pepe sahihi ili M-Kulima iweze kukujibu." : "Enter a valid email address so M-Kulima can reply to your enquiry."); (e.currentTarget.elements.namedItem("email") as HTMLInputElement)?.focus(); return }
      setBusy(true)
      try {
        const res = await fetch("/api/leads", { method: "POST", body: data })
        const body = await res.json()
        if (!res.ok) throw new Error(body.error || "We couldn’t save your enquiry. Please call us.")
        setDone(true)
      } catch (err) { setError(err instanceof Error ? err.message : "Connection unavailable. Please call us.") }
      finally { setBusy(false) }
    }}>
      <label>{sw ? "Jina lako" : "Your full name"}<input name="name" required maxLength={120} autoComplete="name" placeholder={sw ? "Jina kamili" : "Full name"} /></label>
      <div className="form-pair"><label>{sw ? "Namba ya simu" : "Phone number"}<input name="phone" type="tel" autoComplete="tel" required maxLength={30} placeholder="07XX XXX XXX" aria-invalid={invalidPhone || undefined} aria-describedby={invalidPhone ? errorId : undefined} /></label><label>{sw ? "Unahitaji nini?" : "I’m interested in"}<select name="planType" value={planType} onChange={e => { setPlanType(e.target.value); setInvalidEmail(false) }}><option value="M2M">M2M & Internet</option><option value="FIBRE">VodaFibre</option><option value="LIPA">Lipa Kwa Simu</option><option value="M-KULIMA">M-Kulima</option></select></label></div>
      {isKulima && <label>{sw ? "Barua pepe" : "Email address"}<input name="email" type="email" inputMode="email" autoComplete="email" required maxLength={190} placeholder="name@example.com" aria-invalid={invalidEmail || undefined} aria-describedby={invalidEmail ? errorId : undefined} /></label>}
      <label>{sw ? "Eneo / biashara / chama" : "Location / business / cooperative"}<input name="location" maxLength={500} placeholder={sw ? "Eneo lako" : "e.g. Tegeta, Dar es Salaam"} /></label>
      <label>{sw ? "Tuambie zaidi" : "Anything we should know?"}<textarea name="packageSelected" maxLength={200} rows={2} placeholder={sw ? "Unachohitaji (hiari)" : "Your requirements (optional)"} /></label>
      {error && <p id={errorId} className="form-error" role="alert">{error}</p>}
      <button className="site-button" disabled={busy}>{busy ? (sw ? "Inatuma…" : "Sending…") : (sw ? "Tuma ombi" : "Send my enquiry")}<ArrowUpRight size={18} /></button><small>{sw ? "Tunatumia taarifa zako kujibu ombi lako tu." : "We use your details to respond to your enquiry."} <a href="/privacy">{sw ? "Faragha" : "Privacy notice"}</a></small>
    </form>}
  </div></section>
}
