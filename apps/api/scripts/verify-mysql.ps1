param([string]$LaragonRoot = 'C:\laragon')

$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$apiEnv = Join-Path $repoRoot 'apps\api\.env'
$mysqlExe = Join-Path $LaragonRoot 'bin\mysql\mysql-8.4.3-winx64\bin\mysql.exe'
if (-not (Test-Path $apiEnv)) { throw 'No existe apps/api/.env.' }
if (-not (Test-Path $mysqlExe)) { throw "No se encontró MySQL de Laragon en $mysqlExe." }

$urlMatch = [regex]::Match([System.IO.File]::ReadAllText($apiEnv), '(?m)^DATABASE_URL=mysql://([^:]+):([^@]+)@([^:/]+):(\d+)/([^?\r\n]+)')
if (-not $urlMatch.Success) { throw 'DATABASE_URL no tiene el formato esperado de MySQL.' }
$user = [Uri]::UnescapeDataString($urlMatch.Groups[1].Value)
$password = [Uri]::UnescapeDataString($urlMatch.Groups[2].Value)
$hostName = $urlMatch.Groups[3].Value
$port = $urlMatch.Groups[4].Value
$database = $urlMatch.Groups[5].Value
$env:MYSQL_PWD = $password
$mysqlArgs = @('--protocol=TCP', "--host=$hostName", "--port=$port", "--user=$user", "--database=$database", '--batch', '--skip-column-names', "--execute=SHOW TABLES; SELECT COUNT(*) FROM categoria; SELECT COUNT(*) FROM producto; SELECT COUNT(*) FROM usuarioadmin;")
Write-Output 'Tables; then counts in order: categories, products, admin accounts.'
& $mysqlExe @mysqlArgs
$mysqlExitCode = $LASTEXITCODE
Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
if ($mysqlExitCode -ne 0) { throw 'No se pudo verificar la base de datos con el usuario de aplicación.' }
