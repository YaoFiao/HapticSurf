# HapticSurf — Windows PowerShell Release Packager Wrapper
$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
node (Join-Path $RepoRoot "scripts\package-release.mjs")
if ($LASTEXITCODE -ne 0) {
    exit $LASTEXITCODE
}
