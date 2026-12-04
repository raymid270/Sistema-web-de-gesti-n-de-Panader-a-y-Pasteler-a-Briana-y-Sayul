param(
  [string]$MySqlRootPassword = $env:MYSQL_ROOT_PASSWORD,
  [string]$AdminPassword = $env:ADMIN_PASSWORD,
  [string]$LaragonRoot = 'C:\laragon'
)

$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$apiEnv = Join-Path $repoRoot 'apps\api\.env'
$mysqlExe = Join-Path $LaragonRoot 'bin\mysql\mysql-8.4.3-winx64\bin\mysql.exe'

if (-not (Test-Path $mysqlExe)) {
  throw "No se encontró MySQL de Laragon en $mysqlExe. Instala MySQL 8.4 o usa el servicio Docker documentado."
}
if (Test-Path $apiEnv) {
  throw 'Ya existe apps/api/.env. No se sobrescribió; revisa su DATABASE_URL y configura las credenciales de pangest_cms_app manualmente.'
}

$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$appBytes = New-Object byte[] 36
$rng.GetBytes($appBytes)
$appPassword = [BitConverter]::ToString($appBytes).Replace('-', '').ToLowerInvariant()
if (-not $AdminPassword) {
  $adminBytes = New-Object byte[] 24
  $rng.GetBytes($adminBytes)
  $AdminPassword = [Convert]::ToBase64String($adminBytes).Replace('+', 'A').Replace('/', 'B').TrimEnd('=')
}
$mysqlArgs = @('--protocol=TCP', '--host=localhost', '--user=root', '--default-character-set=utf8mb4')
if ($MySqlRootPassword) { $mysqlArgs += "--password=$MySqlRootPassword" }

$sql = @"
CREATE DATABASE IF NOT EXISTS pangest_cms CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS pangest_cms_shadow CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER IF NOT EXISTS 'pangest_cms_app'@'localhost' IDENTIFIED BY '$appPassword';
GRANT ALL PRIVILEGES ON pangest_cms.* TO 'pangest_cms_app'@'localhost';
GRANT ALL PRIVILEGES ON pangest_cms_shadow.* TO 'pangest_cms_app'@'localhost';
FLUSH PRIVILEGES;
"@
$sql | & $mysqlExe @mysqlArgs
if ($LASTEXITCODE -ne 0) { throw 'MySQL rechazó la preparación de la base de datos.' }

$envContent = @"
NODE_ENV=development
PORT=3000
LOG_LEVEL=debug
WEB_ORIGIN=http://localhost:5173
BUSINESS_NAME=Panadería y Pastelería Briana y Sayul
BUSINESS_WHATSAPP=51918304067
DATABASE_URL=mysql://pangest_cms_app:$appPassword@localhost:3306/pangest_cms
SHADOW_DATABASE_URL=mysql://pangest_cms_app:$appPassword@localhost:3306/pangest_cms_shadow
ADMIN_EMAIL=admin@brianaysayul.pe
ADMIN_NAME=Administración PanGest
ADMIN_PASSWORD=$AdminPassword
"@
$encoding = [System.Text.UTF8Encoding]::new($false)
[System.IO.File]::WriteAllText($apiEnv, $envContent, $encoding)
Write-Output 'Base pangest_cms y usuario de aplicación creados. Se guardaron credenciales locales en apps/api/.env.'
if (-not $env:ADMIN_PASSWORD -and -not $PSBoundParameters.ContainsKey('AdminPassword')) {
  Write-Output "Acceso inicial del CMS — correo: admin@brianaysayul.pe — contraseña temporal: $AdminPassword"
}
