# Agent signup

Apply migration `20261210120000_agent_applications` and regenerate Prisma before using registration.
Applications are not users and cannot sign in until a CRM administrator approves them in Field Force.
Approval always creates a Sales Agent, never an elevated role. Existing accounts are never overwritten.

## Google configuration (currently required)

1. Create Google OAuth web client and Android client for the app package and signing certificate (register debug and Shipella release certificates separately).
2. Server environment: `GOOGLE_MOBILE_CLIENT_IDS=<web-client-id>` (comma-separated audiences if needed).
3. Flutter build: `--dart-define=GOOGLE_SERVER_CLIENT_ID=<web-client-id>`.
4. Test Google account selection, token validation and CRM approval end-to-end on the configured build.

The Google button is omitted when the build has no client ID; email applications remain available.
Server validates Google JWT signatures, expiry, issuer, audience and verified email.
Google expedites identity entry; applicants still choose a password for the existing password-only mobile login.

## Offline data migration

New builds use a separate local database per agent and for demo mode. The legacy `mema_rtm.db`
is preserved but not automatically assigned to anyone (it has no owner column).
Before upgrading an existing field device, sync pending records in the old app.
Do not uninstall/clear app storage until any legacy pending work has been recovered.
