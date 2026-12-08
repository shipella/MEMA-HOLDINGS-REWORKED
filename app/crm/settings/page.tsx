"use client"
import {useEffect,useState} from "react"
import {useRouter} from "next/navigation"
export default function Page(){
  const router = useRouter()
  const [accessDenied, setAccessDenied] = useState(false)
  const [profile,setProfile]=useState<{name:string;email:string;role:string;photoUrl?:string}|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[saved,setSaved]=useState(false)
  const [photoBusy, setPhotoBusy] = useState(false), [photoError, setPhotoError] = useState(""), [photoSaved, setPhotoSaved] = useState(false)
  useEffect(() => { setAccessDenied(new URLSearchParams(window.location.search).get("access") === "denied") }, [])
  useEffect(()=>{fetch("/api/crm/profile").then(async r=>{const p=await r.json();if(!r.ok)throw new Error(p.error);setProfile(p)}).catch(()=>setError("Could not load your profile. Check your database connection."))},[])
  return <div className="crm-page"><div className="crm-page-heading"><div><span className="crm-overline">YOUR WORKSPACE</span><h1>Account & security</h1><p>Keep your staff account up to date.</p></div></div>
  {accessDenied && <p className="crm-notice" role="status">You do not have access to that section. Contact a CRM administrator if you need it.</p>}
  {profile && <form className="crm-panel crm-form" onSubmit={async event => {
    event.preventDefault()
    setPhotoBusy(true); setPhotoError(""); setPhotoSaved(false)
    const form = event.currentTarget
    try {
      const response = await fetch("/api/crm/profile/photo", { method: "POST", body: new FormData(form) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      setProfile({ ...profile, photoUrl: result.photoUrl })
      setPhotoSaved(true)
      form.reset()
      router.refresh()
    } catch (error) { setPhotoError(error instanceof Error ? error.message : "Could not upload the photo.") }
    finally { setPhotoBusy(false) }
  }}>
    <div className="panel-heading"><div><h2>Profile photo</h2><p>Upload a JPEG, PNG or WebP up to 2 MB.</p></div>
      {profile.photoUrl && <img className="profile-photo-preview" src={profile.photoUrl} alt="Your profile photo" />}</div>
    <div className="crm-form-grid"><label>Choose a photo<input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required /></label></div>
    {photoError && <p className="crm-error" role="alert">{photoError}</p>}
    {photoSaved && <p className="crm-success" role="status">Profile photo updated.</p>}
    <div className="crm-form-actions"><button className="crm-button" disabled={photoBusy}>{photoBusy ? "Uploading…" : "Upload photo"}</button></div>
  </form>}
  {error&&<p className="crm-error" role="alert">{error}</p>}{saved&&<p className="crm-success" role="status">Your name and password have been updated.</p>}{profile&&<form className="crm-panel crm-form" onSubmit={async e=>{
    e.preventDefault();setBusy(true);setError("");setSaved(false)
    const form=e.currentTarget,data=Object.fromEntries(new FormData(form))
    try{const r=await fetch("/api/crm/profile",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)}),body=await r.json();if(!r.ok)throw new Error(body.error);setSaved(true);form.reset()}catch(err){setError(err instanceof Error?err.message:"Could not save")}finally{setBusy(false)}
  }}><div className="panel-heading"><div><h2>{profile.email}</h2><p>{profile.role}</p></div></div><div className="crm-form-grid"><label>Your name<input name="name" defaultValue={profile.name} required maxLength={120}/></label><label>Current password<input name="currentPassword" type="password" required autoComplete="current-password"/></label><label>New password (16+ characters)<input name="newPassword" type="password" required minLength={16} maxLength={72} autoComplete="new-password"/></label></div><div className="crm-form-actions"><button className="crm-button" disabled={busy}>{busy?"Saving…":"Update account"}</button></div></form>}</div>
}
