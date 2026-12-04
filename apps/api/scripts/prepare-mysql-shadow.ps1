param(
  [string]$MySqlRootPassword = $env:MYSQL_ROOT_PASSWORD,
  [string]$LaragonRoot = 'C:\laragon'
)

$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$apiEnv = Join-Path $repoRoot 'apps\api\.env'
$mysqlExe = Join-Path $LaragonRoot 'bin\mysql\mysql-8.4.3-winx64\bin\mysql.exe'
if (-not (Test-Path $apiEnv)) { throw 'Ejecuta primero setup-mysql.ps1 para crear las credenciales locales.' }
if (-not (Test-Path $mysqlExe)) { throw "No se encontró MySQL de Laragon en $mysqlExe." }

$contents = [System.IO.File]::ReadAllText($apiEnv)
$databaseLine = [regex]::Match($contents, '(?m)^DATABASE_URL=(.+)$')
if (-not $databaseLine.Success) { throw 'No se encontró DATABASE_URL en apps/api/.env.' }
$shadowUrl = $databaseLine.Groups[1].Value -replace '/pangest_cms(?:\?.*)?$', '/pangest_cms_shadow'
if ($shadowUrl -eq $databaseLine.Groups[1].Value) { throw 'DATABASE_URL no apunta a la base pangest_cms esperada.' }

$mysqlArgs = @('--protocol=TCP', '--host=localhost', '--user=root', '--default-character-set=utf8mb4')
if ($MySqlRootPassword) { $mysqlArgs += "--password=$MySqlRootPassword" }
$sql = @"
CREATE DATABASE IF NOT EXISTS pangest_cms_shadow CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
GRANT ALL PRIVILEGES ON pangest_cms_shadow.* TO 'pangest_cms_app'@'localhost';
FLUSH PRIVILEGES;
"@
$sql | & $mysqlExe @mysqlArgs
if ($LASTEXITCODE -ne 0) { throw 'MySQL rechazó la preparación de la base de datos shadow.' }

if ($contents -notmatch '(?m)^SHADOW_DATABASE_URL=') {
  $contents = $contents.TrimEnd() + "`nSHADOW_DATABASE_URL=$shadowUrl`n"
  [System.IO.File]::WriteAllText($apiEnv, $contents, [System.Text.UTF8Encoding]::new($false))
}
Write-Output 'Base shadow y permisos de migración preparados.'
