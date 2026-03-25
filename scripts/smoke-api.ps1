# Приёмочные проверки REST API (пункт плана: smoke после docker compose up).
# Запуск: из корня репозитория `npm run verify:smoke` или:
#   powershell -ExecutionPolicy Bypass -File scripts/smoke-api.ps1
# Требуется: поднятый backend (например docker compose), порт по умолчанию 8080.

$ErrorActionPreference = 'Stop'
$base = if ($env:SMOKE_API_BASE) { $env:SMOKE_API_BASE.TrimEnd('/') } else { 'http://localhost:8080' }

function Test-Status {
  param([string]$Url, [int[]]$Expected)
  $r = curl.exe -s -o NUL -w "%{http_code}" $Url
  $code = [int]$r
  if ($code -eq 0) {
    throw "Нет ответа от $Url (HTTP 0). Запусти стенд: docker compose up, затем повтори проверку."
  }
  if ($Expected -notcontains $code) {
    throw "GET $Url -> HTTP $code (ожидали: $($Expected -join ', '))"
  }
  Write-Host "OK  $Url -> HTTP $code"
}

Write-Host "Smoke API: base=$base"
Test-Status -Url "$base/api/health" -Expected @(200)
Test-Status -Url "$base/api/compositions" -Expected @(401)
Write-Host "Smoke API: все проверки прошли."
