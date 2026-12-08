# Local MariaDB test server for MEMA (portable, no Windows service/admin needed).
# Usage: powershell -ExecutionPolicy Bypass -File scripts\local-mysql.ps1 init|start|stop|status
# Everything lives under .cache\ (gitignored). Passwords are generated on init and
# stored only in .cache\mariadb-root.txt / .cache\mema-db-password.txt - never print them.
param([ValidateSet('init','start','stop','status')][string]$Action = 'status')

$ErrorActionPreference = 'Stop'
$root  = Split-Path -Parent $PSScriptRoot
$base  = Join-Path $root '.cache\mariadb-dl\mariadb-11.4.4-winx64'
$bin   = Join-Path $base 'bin'
$data  = Join-Path $root '.cache\mariadb-data'
$ini   = Join-Path $root '.cache\mariadb-my.ini'
$port  = 3307
$mysqld = Join-Path $bin 'mysqld.exe'
$client = Join-Path $bin 'mysql.exe'
$admin  = Join-Path $bin 'mysqladmin.exe'
$rootPwFile = Join-Path $root '.cache\mariadb-root.txt'
$dbPwFile   = Join-Path $root '.cache\mema-db-password.txt'
$dbName = 'mema_test'
$dbUser = 'mema'

function Fwd([string]$p) { return ($p -replace '\\','/') }
function Ensure-Ini {
  $c = @"
[mysqld]
basedir=$(Fwd $base)
datadir=$(Fwd $data)
port=$port
bind-address=127.0.0.1
character-set-server=utf8mb4
collation-server=utf8mb4_unicode_ci
log-error=$(Fwd (Join-Path $root '.cache\mariadb-error.log'))
[mysql]
port=$port
"@
  Set-Content -Path $ini -Value $c -Encoding ascii
}
function Test-Port { return [bool](Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) }
function Wait-Port([int]$seconds = 30) {
  for ($i = 0; $i -lt $seconds; $i++) { if (Test-Port) { return $true }; Start-Sleep -Milliseconds 1000 }
  return $false
}
function Start-Server {
  if (Test-Port) { Write-Output "already running on port $port"; return }
  Start-Process -FilePath $mysqld -ArgumentList "--defaults-file=`"$ini`"" -WindowStyle Hidden
  if (Wait-Port) { Write-Output "started on 127.0.0.1:$port" } else { throw 'MariaDB did not start. See .cache\mariadb-error.log' }
}
function RootPw { return (Get-Content $rootPwFile -Raw).Trim() }

if ($Action -eq 'init') {
  if (-not (Test-Path $mysqld)) { throw "MariaDB binaries not found at $bin - download/extract mariadb-11.4.4-winx64.zip into .cache\mariadb-dl first." }
  New-Item -ItemType Directory -Force (Split-Path $data) | Out-Null
  if (-not (Test-Path $rootPwFile)) { Set-Content $rootPwFile ([guid]::NewGuid().ToString('N')) -NoNewline }
  if (-not (Test-Path $dbPwFile))   { Set-Content $dbPwFile   ([guid]::NewGuid().ToString('N')) -NoNewline }
  Ensure-Ini
  if (-not (Test-Path (Join-Path $data 'mysql'))) {
    Write-Output 'initializing data directory...'
    & (Join-Path $bin 'mariadb-install-db.exe') "--datadir=$(Fwd $data)" "--password=$(RootPw)" "--port=$port"
    if ($LASTEXITCODE -ne 0) { throw "mariadb-install-db failed with $LASTEXITCODE" }
  }
  Start-Server
  $dbPw = (Get-Content $dbPwFile -Raw).Trim()
  $sql = "CREATE DATABASE IF NOT EXISTS $dbName CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;" +
         "CREATE USER IF NOT EXISTS '$dbUser'@'127.0.0.1' IDENTIFIED BY '$dbPw';" +
         "GRANT ALL PRIVILEGES ON $dbName.* TO '$dbUser'@'127.0.0.1';" +
         "CREATE USER IF NOT EXISTS '$dbUser'@'localhost' IDENTIFIED BY '$dbPw';" +
         "GRANT ALL PRIVILEGES ON $dbName.* TO '$dbUser'@'localhost';" +
         'FLUSH PRIVILEGES;'
  & $client "--host=127.0.0.1" "--port=$port" "--user=root" "-p$(RootPw)" -e $sql
  if ($LASTEXITCODE -ne 0) { throw "database/user creation failed with $LASTEXITCODE" }
  Write-Output "database '$dbName' and user '$dbUser' ready on 127.0.0.1:$port"
}
elseif ($Action -eq 'start') { Ensure-Ini; Start-Server }
elseif ($Action -eq 'stop') {
  if (Test-Path $rootPwFile) {
    & $admin "--host=127.0.0.1" "--port=$port" "--user=root" "-p$(RootPw)" shutdown 2>$null
    if (Wait-Port 10) { throw 'server did not shut down cleanly' }
    Write-Output 'stopped'
  } else { Write-Output 'not initialized' }
}
else {
  if (Test-Port) {
    $v = & $client "--host=127.0.0.1" "--port=$port" "--user=root" "-p$(RootPw)" -N -e 'SELECT VERSION()' 2>$null
    Write-Output "running on 127.0.0.1:$port (version $v)"
  } else { Write-Output "not running on port $port" }
}
