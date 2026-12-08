"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowUpRight, ArrowLeft, Eye, EyeOff, LockKeyhole } from "lucide-react"

type Step = "password" | "setup" | "verify" | "recover" | "recovery-codes"
const titles = {
  password: <>A new day.<br />Let&apos;s get to work.</>,
  setup: "Set up your authenticator",
  verify: "Verify your sign-in",
  recover: "Use a recovery code",
  "recovery-codes": "Save your recovery codes",
}
const prompts = {
  password: "Sign in with your staff account.",
  setup: "Enter the one-time setup code from your MEMA administrator.",
  verify: "Enter the six-digit code from your authenticator app.",
  recover: "Enter one of the recovery codes you saved when you enrolled.",
  "recovery-codes": "Keep these codes somewhere private, separate from your authenticator. Each code works once and this is the only time they’re shown.",
}

export default function Login() {
  const router = useRouter()
  const [step, setStep] = useState<Step>("password")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)
  const [enrollment, setEnrollment] = useState<{ qr: string; secret: string }>()
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([])
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (step !== "password") heading.current?.focus()
  }, [step])

  function goTo(step: Step) {
    setError("")
    setStep(step)
  }

  function openWorkspace() {
    router.push("/crm")
    router.refresh()
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setBusy(true)
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    const body = step === "password" ? fields : { ...fields, step }
    try {
      const response = await fetch(step === "password" ? "/api/auth/login" : "/api/auth/mfa", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Could not sign in")
      if (result.next === "setup") {
        goTo("setup")
      } else if (result.next === "verify") {
        if (result.qr && result.secret) setEnrollment({ qr: result.qr, secret: result.secret })
        goTo("verify")
      } else if (result.recoveryCodes) {
        setEnrollment(undefined)
        setRecoveryCodes(result.recoveryCodes)
        goTo("recovery-codes")
      } else {
        openWorkspace()
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "Connection unavailable. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  const codeLabel = step === "setup" ? "Setup code" : step === "recover" ? "Recovery code" : "Authenticator code"
  return (
    <main className="crm-login">
      <div className="crm-login-story">
        <Link href="/" className="login-brand"><img src="/media/mema-logo-white.png" alt="MEMA Holdings" width="110" height="80" /></Link>
        <div>
          <span className="crm-overline">THE MEMA WORKSPACE</span>
          <h1>Good connections.<br />Great teamwork.</h1>
          <p>Your people, pipeline and everyday progress.<br />One connected place to make it happen.</p>
          <div className="login-portfolios"><span>01 &nbsp; M2M & Internet</span><span>02 &nbsp; Lipa Kwa Simu</span><span>03 &nbsp; M-Kulima</span></div>
        </div>
        <small>Built for the people moving MEMA forward.</small>
      </div>
      <div className="crm-login-form">
        <Link href="/" className="login-back"><ArrowLeft size={15} />Back to website</Link>
        <div className="login-form-inner">
          <span className="login-lock"><LockKeyhole size={22} /></span>
          <span className="crm-overline">{step === "password" ? "WELCOME BACK" : "ACCOUNT SECURITY"}</span>
          <h2 tabIndex={-1} ref={heading}>{titles[step]}</h2>
          <p>{prompts[step]}</p>
          {step === "verify" && enrollment && (
            <div className="login-enrollment">
              <p>Scan this QR code in your authenticator app, then enter the code it generates.</p>
              <img src={enrollment.qr} alt="QR code for MEMA CRM authenticator setup" width="180" height="180" />
              <details><summary>Enter the key manually</summary><code>{enrollment.secret}</code><p>Use a time-based account named MEMA CRM.</p></details>
            </div>
          )}
          {step === "recovery-codes" ? (
            <div className="login-recovery">
              <ul aria-label="Recovery codes">{recoveryCodes.map(code => <li key={code}><code>{code}</code></li>)}</ul>
              <button type="button" className="crm-button" onClick={openWorkspace}>Continue to workspace<ArrowUpRight size={18} /></button>
            </div>
          ) : (
            <form key={step} onSubmit={submit}>
              {step === "password" ? <>
                <label>Work email<input name="email" type="email" autoComplete="username" placeholder="you@mema.co.tz" required maxLength={190} /></label>
                <label>Password<span className="password-field">
                  <input name="password" type={show ? "text" : "password"} autoComplete="current-password" required maxLength={256} />
                  <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                </span></label>
              </> : (
                <label>{codeLabel}<input name="code" type="text" autoCapitalize="none" spellCheck={false}
                  inputMode={step === "verify" ? "numeric" : "text"}
                  autoComplete={step === "verify" ? "one-time-code" : "off"}
                  pattern={step === "verify" ? "[0-9]{6}" : undefined}
                  maxLength={step === "verify" ? 6 : 64} required
                /></label>
              )}
              {error && <p role="alert" className="crm-error">{error}</p>}
              <button className="crm-button" disabled={busy}>{busy ? "Checking…" : step === "password" ? "Sign in to workspace" : "Verify code"}<ArrowUpRight size={18} /></button>
            </form>
          )}
          <div className="login-mfa-actions">
            {step === "verify" && !enrollment && <button type="button" className="preview-link" disabled={busy} onClick={() => goTo("recover")}>Use a recovery code</button>}
            {step === "recover" && <button type="button" className="preview-link" disabled={busy} onClick={() => goTo("verify")}>Use an authenticator code</button>}
            {step !== "password" && step !== "recovery-codes" && <button type="button" className="preview-link" disabled={busy} onClick={() => { setEnrollment(undefined); goTo("password") }}>Back to sign-in</button>}
          </div>
          {step === "password" && <p className="login-help">Need access or a password reset? Contact your MEMA administrator. Staff accounts are not publicly registered.</p>}
        </div>
        <small className="login-legal">MEMA Holdings Ltd · Authorized staff only.</small>
      </div>
    </main>
  )
}
