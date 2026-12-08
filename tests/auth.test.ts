import { test } from "node:test"
import assert from "node:assert/strict"
import { SignJWT } from "jose"
import { createToken, createMfaChallenge, credentialVersion, verifyToken, verifyMfaChallenge, hashPassword, verifyPassword } from "../lib/auth"
import { authenticator, authenticatorCounter, createMfaSecret, decryptMfaSecret, encryptMfaSecret, matchesMfaDigest, mfaCodeDigest } from "../lib/crm/mfa"
import { sameOrigin } from "../lib/request-origin"
process.env.AUTH_SECRET = "test-only-session-secret-that-is-never-a-production-secret"

test("origin check accepts the actual loopback or browser host and rejects cross-site origins", () => {
  const signIn = (origin: string, host: string, site?: string) => new Request("http://localhost:3000/api/auth/login", {
    headers: { origin, host, ...(site && { "sec-fetch-site": site }) },
  })
  assert.equal(sameOrigin(signIn("http://127.0.0.1:3000", "127.0.0.1:3000")), true)
  assert.equal(sameOrigin(signIn("https://crm.example.test", "crm.example.test", "same-origin")), true)
  assert.equal(sameOrigin(signIn("https://another.example.test", "crm.example.test", "same-site")), false)
  assert.equal(sameOrigin(signIn("https://crm.example.test", "crm.example.test", "cross-site")), false)
  assert.equal(sameOrigin(signIn("null", "localhost:3000")), false)
})

test("sessions round trip without exposing passwords", async () => {
  const token = await createToken({ userId: 12, email: "staff@example.test" })
  assert.deepEqual(await verifyToken(token), { userId: 12, email: "staff@example.test" })
  assert.equal(await verifyToken(token + "tampered"), null)
})
test("session requires a positive integer user ID", async () => {
  const token = await new SignJWT({ userId: 1.5, email: "staff@example.test" })
    .setProtectedHeader({ alg: "HS256" }).setExpirationTime("1h")
    .sign(new TextEncoder().encode(process.env.AUTH_SECRET))
  assert.equal(await verifyToken(token), null)
})
test("expired sessions are rejected", async () => {
  const token = await new SignJWT({ userId: 1, email: "staff@example.test" })
    .setProtectedHeader({ alg: "HS256" }).setExpirationTime(1)
    .sign(new TextEncoder().encode(process.env.AUTH_SECRET))
  assert.equal(await verifyToken(token), null)
})
test("session credential version changes when the password hash changes", async () => {
  const version = credentialVersion("first-password-hash")
  const token = await createToken({ userId: 12, email: "staff@example.test", credentialVersion: version })
  assert.equal((await verifyToken(token))?.credentialVersion, version)
  assert.notEqual(version, credentialVersion("changed-password-hash"))
  assert.notEqual(version, "first-password-hash")
})
test("password hash validates only the correct password", async () => {
  const hash = await hashPassword("a-test-password-only")
  assert.notEqual(hash, "a-test-password-only")
  assert.equal(await verifyPassword("a-test-password-only", hash), true)
  assert.equal(await verifyPassword("wrong", hash), false)
})

test("MFA challenges are not CRM sessions and expire", async () => {
  const info = { userId: 12, credentialVersion: "credential", generation: "generation", revision: 0 }
  const challenge = await createMfaChallenge(info)
  assert.equal((await verifyMfaChallenge(challenge))?.userId, 12)
  assert.equal(await verifyToken(challenge), null)
  assert.equal(await verifyMfaChallenge(await createMfaChallenge(info, 1)), null)
})

test("MFA secrets are encrypted per account and codes are time-limited", () => {
  process.env.CRM_MFA_KEY = "ab".repeat(32)
  const secret = createMfaSecret()
  const encrypted = encryptMfaSecret(secret, 12)
  assert.notEqual(encrypted, secret)
  assert.equal(decryptMfaSecret(encrypted, 12), secret)
  assert.throws(() => decryptMfaSecret(encrypted, 13))
  const timestamp = Date.UTC(2026, 11, 7)
  const token = authenticator(secret, "staff@example.test").generate({ timestamp })
  assert.equal(authenticatorCounter(secret, token, timestamp), timestamp / 30000)
  assert.equal(authenticatorCounter(secret, token, timestamp + 90000), null)
  assert.ok(matchesMfaDigest("ABCDEF", mfaCodeDigest("abcdef")))
  assert.ok(!matchesMfaDigest("different", mfaCodeDigest("abcdef")))
})
