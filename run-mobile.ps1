$ErrorActionPreference = "Stop"

$nodePath = Join-Path $PSScriptRoot "tools\node-v24.16.0-win-x64"
$env:Path = "$nodePath;$env:Path"

& (Join-Path $nodePath "npm.cmd") run dev:mobile
