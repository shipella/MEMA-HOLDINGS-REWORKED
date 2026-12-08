# One-command website update package for cPanel.
# Builds the Next.js app locally and zips .next (excluding cache/dev) to
# .cache\mema-next-build.zip — the single file to upload to cPanel.
#
# Usage: powershell -ExecutionPolicy Bypass -File scripts\package-update.ps1
# Then in cPanel File Manager (folder: mema-app):
#   1. Upload mema-next-build.zip
#   2. Extract it over the existing .next folder (delete .next first)
#   3. Restart the Node app (Node.js Selector -> mema-app -> Restart)
#
# Note: changes to prisma/schema.prisma or .env also need a server-side
# `npx prisma generate` (and migrations) — see docs/CPANEL-LIVE-GUIDE.md.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$env:APP_BASE_URL = 'https://preview.mema.co.tz'
$env:NEXT_PUBLIC_MEMA_WHATSAPP = '255753221868'

Write-Host 'Building production bundle...' -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) { throw "Build failed with exit code $LASTEXITCODE" }

$zip = Join-Path $root '.cache\mema-next-build.zip'
if (Test-Path $zip) { Remove-Item $zip -Force }
Write-Host 'Packaging .next (excluding cache/dev)...' -ForegroundColor Cyan
tar -a -cf $zip --exclude=.next/cache --exclude=.next/dev -C $root .next
if ($LASTEXITCODE -ne 0) { throw "Packaging failed with exit code $LASTEXITCODE" }

$tmpDir = Join-Path $env:LOCALAPPDATA 'Temp\opencode'
New-Item -ItemType Directory -Force $tmpDir | Out-Null
Copy-Item $zip (Join-Path $tmpDir 'mema-next-build.zip') -Force

$item = Get-Item $zip
Write-Host "`nDone: $($item.FullName) ($([math]::Round($item.Length/1MB,2)) MB)" -ForegroundColor Green
Write-Host 'Upload this ONE file to cPanel folder mema-app, extract over .next, then Restart the Node app.'
