# Build a cPanel upload archive from an explicit allowlist.
# Never includes .env, node_modules, .next, .cache, .git, private uploads, backups, or legacy PHP app folders.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$stage = Join-Path $root ".cache\cpanel-package-$stamp"
$zip = Join-Path $root ".cache\mema-cpanel-$stamp.zip"

$directories = @('app', 'components', 'dictionaries', 'hooks', 'lib', 'prisma', 'public', 'scripts', 'styles')
$files = @(
  'package.json', 'package-lock.json', 'tsconfig.json', 'next-env.d.ts',
  'next.config.mjs', 'postcss.config.mjs', 'proxy.ts', 'server.cjs',
  '.env.cpanel.example', 'docs\CPANEL-HOSTING.md', 'docs\CPANEL-LIVE-GUIDE.md'
)

New-Item -ItemType Directory -Force -Path $stage | Out-Null
foreach ($dir in $directories) {
  $source = Join-Path $root $dir
  if (-not (Test-Path $source)) { throw "Missing required directory: $dir" }
  Copy-Item -Path $source -Destination (Join-Path $stage $dir) -Recurse -Force
}
foreach ($file in $files) {
  $source = Join-Path $root $file
  if (-not (Test-Path $source)) { throw "Missing required file: $file" }
  $destination = Join-Path $stage $file
  New-Item -ItemType Directory -Force -Path (Split-Path $destination) | Out-Null
  Copy-Item -Path $source -Destination $destination -Force
}

# The Next.js app must not ship the retired PHP front controller or its rewrites.
foreach ($legacy in @('public\index.php', 'public\.htaccess', 'public\icon.svg', 'public\icon-dark-32x32.png', 'public\icon-light-32x32.png')) {
  $path = Join-Path $stage $legacy
  if (Test-Path $path) { Remove-Item -Path $path -Force }
}

$forbidden = Get-ChildItem -Path $stage -Recurse -Force | Where-Object {
  $relative = $_.FullName.Substring($stage.Length + 1).Replace('\', '/')
  $relative -eq '.env' -or $relative -match '(^|/)(node_modules|\.next|\.cache|\.git|private-uploads)(/|$)' -or $relative -match '\.(php|bak)$' -or ($relative -match '\.sql$' -and $relative -notmatch '^prisma/migrations/') -or $relative -match '(^|/)\.htaccess$'
}
if ($forbidden) {
  throw "Forbidden deployment files were staged: $($forbidden.FullName -join ', ')"
}

New-Item -ItemType Directory -Force -Path (Split-Path $zip) | Out-Null
Compress-Archive -Path (Join-Path $stage '*') -DestinationPath $zip -CompressionLevel Optimal
$archive = Get-Item $zip
$count = (Get-ChildItem -Path $stage -Recurse -File).Count
Write-Output "cPanel package created:"
Write-Output $archive.FullName
Write-Output "Files: $count"
Write-Output ("Size MB: {0:N2}" -f ($archive.Length / 1MB))
Write-Output "Upload this ZIP to the cPanel home directory (outside public_html), extract it into the Node app root, then follow docs/CPANEL-LIVE-GUIDE.md."
