"use client"
import { useState } from "react"
import { ArrowUpRight, Building2, Church, UserRound, CheckCircle2, Upload } from "lucide-react"
import { lipaRequirements, requiredDocuments, validateLipa } from "@/lib/commerce/contracts"
import { getShopWhatsApp } from "@/lib/constants"
import { useLang } from "@/lib/i18n"
type BusinessType = keyof typeof lipaRequirements
export default function LipaApplicationForm() {
  const [type,setType] = useState<BusinessType>("PERSONAL")
  const [institution,setInstitution] = useState("")
  const [filename,setFilename] = useState("")
  const [busy,setBusy] = useState(false), [error,setError] = useState(""), [reference,setReference] = useState("")
  const sw = useLang() === "sw"
  const docLabel = (key: string, fallback: string) => {
    if (!sw) return fallback
    const map: Record<string, string> = {
      tin: "Cheti cha TIN",
      licence: "Leseni ya biashara",
      registration: type === "COMPANY" ? "Dondoo la BRELA / cheti cha ushirika" : "Cheti cha usajili",
      nida: type === "COMPANY" ? "NIDA za mwakilishi na wanahisa wenye 5% na zaidi" : "NIDA za mwakilishi / wakurugenzi / viongozi wa kanisa",
      introduction: "Barua ya utambulisho yenye muhuri",
      memorandum: "Hati ya kumbukumbu kamili (MOU)",
      constitution: "Katiba",
      businessPhoto: "Picha ya mbele ya biashara",
    }
    return map[key] ?? fallback
  }
  return <section id="enquire" className="lipa-application-section"><div className="site-wrap">
    <div className="section-heading"><div><span className="eyebrow">LIPA KWA SIMU · {sw ? "OMBI" : "APPLICATION"}</span><h2>{sw ? <>Biashara yako.<br/>Hatua yako inayofuata.</> : <>Your business.<br/>Your next step.</>}</h2></div><p>{sw ? "Chagua aina ya biashara yako. Nyaraka zako zinakwenda kwa faragha kwa timu iliyoidhinishwa ya MEMA kwa ajili ya ukaguzi wa usajili." : "Choose your business type. Your documents go privately to MEMA’s authorized team for registration review."}</p></div>
    <div className="business-type-picker" role="group" aria-label={sw ? "Aina ya biashara" : "Business type"}>
      {([
        ["PERSONAL", sw ? "Binafsi / mfanyabiashara binafsi" : "Personal / sole trader", UserRound],
        ["COMPANY", sw ? "Kampuni iliyosajiliwa" : "Registered company", Building2],
        ["INSTITUTION", sw ? "NGO / kanisa / taasisi" : "NGO / church / institute", Church],
      ] as const).map(([value, label, Icon]) => (
        <button type="button" key={value} aria-pressed={type === value} disabled={busy} onClick={() => { if(type!==value){setFilename("");setInstitution("")} setType(value); setError("") }}>
          <Icon size={23} /><span>{label}</span><span className="type-radio" aria-hidden="true" />
        </button>
      ))}
    </div>
    {reference ? <div className="application-success" role="status"><CheckCircle2 size={42}/><h3>{sw ? "Ombi limepokelewa." : "Application received."}</h3><p>{sw ? "Rejea yako:" : "Your reference:"} <strong>{reference}</strong></p><p>{sw ? "MEMA itakagua nyaraka zako na itawasiliana nawe. Kuwasilisha si kibali wala uanzishaji." : "MEMA will review your documents and contact you. Submission is not approval or activation."}</p><a className="site-button" href={`https://wa.me/${getShopWhatsApp()}?text=${encodeURIComponent(sw ? `Habari MEMA, tafadhali nifuatilie ombi langu la Lipa ${reference}.` : `Hello MEMA, please follow up on my Lipa application ${reference}.`)}`} target="_blank" rel="noreferrer">{sw ? "Fuatilia kwenye WhatsApp" : "Follow up on WhatsApp"}<ArrowUpRight size={17}/></a><p>{sw ? "Hakuna nyaraka za utambulisho wala taarifa za benki zinazojumuishwa kwenye kiungo hiki." : "No identity documents or bank details are included in this link."}</p></div> :
    <form key={type} className="lipa-application-form" method="post" action="/api/lipa" encType="multipart/form-data" aria-describedby={error?"lipa-application-error":undefined} onSubmit={async e=>{
      e.preventDefault(); setError("")
      const form=e.currentTarget, body=new FormData(form)
      form.querySelectorAll('[aria-invalid="true"]').forEach(field=>{field.removeAttribute("aria-invalid");field.removeAttribute("aria-describedby")})
      const data: Record<string,unknown>={businessType:type}
      if(type==="INSTITUTION") data.institutionType=institution
      for(const key of ["businessName","representative","businessActivity","phone","otherContacts","location","tillPhone","bankName","bankBranch","accountName","accountNumber"]) data[key]=String(body.get(key)||"")
      for(const key of ["agentRegistration","noMpesa","consent"]) data[key]=body.get(key)==="on"
      const valid=validateLipa(data)
      if(!valid.success) {setError(sw ? "Tafadhali jaza taarifa zinazohitajika kwa usahihi." : valid.error.issues[0].message); const field=form.elements.namedItem(String(valid.error.issues[0].path[0]));if(field instanceof HTMLElement){field.setAttribute("aria-invalid","true");field.setAttribute("aria-describedby","lipa-application-error");field.focus()}return}
      let bytes=0
      for(const [,file]of body) if(file instanceof File) {bytes+=file.size;if(file.size>5*1024*1024){setError(sw ? "Kila waraka lazima uwe 5 MB au mdogo zaidi." : "Each document must be 5 MB or smaller.");return}}
      if(bytes>49*1024*1024){setError(sw ? "Jumla ya nyaraka lazima iwe chini ya 49 MB." : "Documents must total less than 49 MB.");return}
      body.set("details",JSON.stringify(valid.data));setBusy(true)
      try {const response=await fetch("/api/lipa",{method:"POST",body}),json=await response.json();if(!response.ok)throw new Error(json.error||(sw ? "Imeshindwa kuwasilisha. Tafadhali jaribu tena." : "Submission failed. Please retry."));setReference(json.reference)}
      catch(e){setError(e instanceof Error?e.message:(sw ? "Imeshindwa kuwasilisha. Tafadhali jaribu tena." : "Submission failed. Please retry."))}finally{setBusy(false)}
    }}>
      <noscript><p className="form-error">{sw ? "Washa JavaScript kukamilisha ombi hili, au wasiliana na MEMA kwa msaada wa usajili." : "Enable JavaScript to complete this application, or contact MEMA for registration assistance."}</p></noscript>
      <fieldset disabled={busy}><legend><span>01</span> {sw ? "Taarifa za biashara na mawasiliano" : "Business & contact details"}</legend><div className="application-fields">
        <label>{type==="PERSONAL"?(sw ? "Jina lako kamili / jina la biashara" : "Your full name / business name"):(sw ? "Jina la biashara / taasisi iliyosajiliwa" : "Registered business / institution name")}<input name="businessName" required minLength={2} maxLength={200} autoComplete="organization"/></label>
        <label>{sw ? "Jina la mwakilishi / opereta wa Lipa" : "Representative / Lipa operator name"}<input name="representative" required minLength={2} maxLength={150} autoComplete="name"/></label>
        <label>{sw ? "Aina ya biashara / shughuli" : "Type of business / activity"}<input name="businessActivity" required minLength={2} maxLength={500} placeholder={sw ? "mf. Duka la rejareja" : "e.g. Retail shop"}/></label>
        <label>{sw ? "Namba ya mawasiliano ya mteja" : "Customer contact number"}<input name="phone" required type="tel" autoComplete="tel" placeholder="07XX XXX XXX" maxLength={30}/></label>
        <label>{sw ? "Mawasiliano mengine ya mteja (hiari)" : "Other customer contacts (optional)"}<input name="otherContacts" maxLength={500}/></label>
        <label>{sw ? "Eneo la biashara" : "Business location"}<input name="location" required minLength={2} maxLength={500} autoComplete="street-address" placeholder={sw ? "Mkoa, wilaya na anwani ya biashara" : "Region, district and business address"}/></label>
      </div></fieldset>
      <fieldset disabled={busy}><legend><span>02</span> {sw ? "Namba ya Vodacom Lipa" : "Vodacom Lipa number"}</legend><div className="application-fields"><label>{sw ? "Namba mpya / iliyosajiliwa ya Vodacom Lipa" : "New / registered Vodacom Lipa number"}{type==="INSTITUTION"?(sw ? " (ikiwa inapatikana)" : " (if available)"):""}<input name="tillPhone" type="tel" maxLength={30} placeholder="07XX XXX XXX"/></label><p className="application-guidance">{type==="INSTITUTION"?(sw ? "MEMA inaweza kumtuma wakala kusajili laini ya Vodacom." : "MEMA can arrange an agent to register the Vodacom line."):(sw ? "Toa laini mpya ya Vodacom iliyosajiliwa inayokusudiwa kwa Lipa." : "Provide the newly registered Vodacom line intended for Lipa.")}</p></div>
        {type==="INSTITUTION"&&<label className="application-checkbox"><input type="checkbox" name="agentRegistration"/>{sw ? "Tafadhali mtume wakala kusajili laini ya Vodacom Lipa." : "Please send an agent to register the Vodacom Lipa line."}</label>}
        {type==="PERSONAL"&&<label className="application-checkbox"><input type="checkbox" name="noMpesa" required/>{sw ? "Nathibitisha kuwa hakuna akaunti ya M-Pesa iliyofunguliwa kwenye namba hii ya Lipa. Usiwashe M-Pesa. (Asifungue M-Pesa.)" : "I confirm that no M-Pesa account has been opened on this Lipa number. Do not activate M-Pesa. (Asifungue M-Pesa.)"}</label>}
      </fieldset>
      {type==="COMPANY"&&<fieldset disabled={busy}><legend><span>03</span> {sw ? "Taarifa za benki za kampuni" : "Company bank information"}</legend><div className="application-fields">{([["bankName",sw ? "Jina la benki" : "Bank name"],["bankBranch",sw ? "Tawi" : "Branch"],["accountName",sw ? "Jina la akaunti" : "Account name"],["accountNumber",sw ? "Namba ya akaunti" : "Account number"]] as const).map(([name,label])=><label key={name}>{label}<input name={name} required maxLength={name==="accountNumber"?80:120}/></label>)}</div></fieldset>}
      <fieldset disabled={busy}><legend><span>{type==="COMPANY"?"04":"03"}</span> {sw ? "Nyaraka zinazohitajika" : "Required documents"}</legend><p>{sw ? "PDF, JPEG au PNG, hadi MB 5 kwa kila faili na MB 49 kwa jumla. Jumuisha VITambulisho vya wawakilishi wote husika ambapo faili nyingi zinaruhusiwa." : "PDF, JPEG or PNG, up to 5 MB per file and 49 MB total. Include every relevant representative’s ID where multiple files are allowed."}</p>{type==="COMPANY"&&<p className="application-guidance">
          <strong>LIPA COMPANY MERCHANT FORM</strong><br/>
          {sw?"Pakua fomu, ijaze, kisha pakia nakala iliyojazwa (inahitajika).":"Download the PDF, fill it in and upload your completed copy (required)."}
          <span className="merchant-actions">
            <a className="site-button" href="/api/lipa/form" download>{sw?"Pakua fomu":"Download form"}</a>
            <label className="site-button"><Upload size={17}/>{sw?"Pakia fomu":"Upload form"}
              <input name="webform" type="file" required accept=".pdf,image/jpeg,image/png" onChange={e=>setFilename(e.target.files?.[0]?.name||"")}/>
            </label>
          </span>
          <span role="status">{filename}</span>
        </p>}
        {type==="INSTITUTION"&&<div className="application-fields">
          <label>{sw?"Aina ya taasisi":"Organisation type"}
            <select required name="institutionType" value={institution} onChange={e=>setInstitution(e.target.value)}>
              <option value="">{sw?"Chagua aina":"Select type"}</option>
              <option value="NGO">NGO</option><option value="CHURCH">{sw?"Kanisa":"Church"}</option><option value="INSTITUTE">{sw?"Taasisi":"Institute"}</option>
            </select>
          </label>
          <p className="application-guidance">{sw?"Katiba ni ya hiari kwa makanisa pekee. Ni lazima kwa NGO na taasisi.":"Constitution (Katiba) is optional for churches only. NGOs and institutes must upload it."}</p>
        </div>}
        <div className="document-upload-grid">{requiredDocuments(type,institution).filter(doc=>doc.key!=="webform").map(doc=><label className="document-upload" key={doc.key}><Upload size={20}/><strong>{docLabel(doc.key, doc.label)}</strong><span>{doc.required?(sw ? "Inahitajika" : "Required"):(sw ? "Hiari" : "Optional")}{doc.multiple?(sw ? " · Faili nyingi zinaruhusiwa" : " · Multiple files allowed"):""}</span><input name={doc.key} type="file" accept={doc.key==="businessPhoto"?"image/jpeg,image/png":".pdf,image/jpeg,image/png"} required={doc.required} multiple={doc.multiple}/></label>)}</div></fieldset>
      <label className="application-checkbox consent-checkbox"><input type="checkbox" name="consent" required disabled={busy}/><span>{sw ? <>Nakubali timu iliyoidhinishwa ya MEMA kuchakata nyaraka hizi na kuzishiriki na Vodacom inapohitajika kwa usajili wangu wa Lipa. <a href="/privacy">Ilani ya faragha</a></> : <>I consent to MEMA’s authorized team processing these documents and sharing them with Vodacom where necessary for my Lipa registration. <a href="/privacy">Privacy notice</a></>}</span></label>
      {error&&<p id="lipa-application-error" className="form-error" role="alert">{error}</p>}
      <div className="application-submit"><p>{sw ? "Usajili unabaki chini ya uhakiki na idhini. Faili si media za umma za tovuti." : "Registration remains subject to verification and approval. Files are not public website media."}</p><button className="site-button" disabled={busy}>{busy?(sw ? "Inapakia ombi…" : "Uploading application…"):(sw ? "Wasilisha ombi la Lipa" : "Submit Lipa application")}<ArrowUpRight size={18}/></button></div>
    </form>}
  </div></section>
}
