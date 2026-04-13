Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$preferredPython = "C:\Users\Dev Profile\AppData\Local\Python\bin\python.exe"
$pythonPath = $null

if (Test-Path -LiteralPath $preferredPython) {
  $pythonPath = $preferredPython
} else {
  $cmd = Get-Command python -All -ErrorAction SilentlyContinue |
    Where-Object { $_.Source -notlike "*WindowsApps*" } |
    Select-Object -First 1
  if ($cmd) {
    $pythonPath = $cmd.Source
  }
}

if (-not $pythonPath) {
  throw "Python not found for doctor.ps1"
}

& $pythonPath scripts/doctor.py
