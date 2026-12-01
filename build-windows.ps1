$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (-not (Test-Path 'desktop/node_modules/electron-builder')) {
  Write-Host 'Installing desktop build tools...'
  npm ci --prefix desktop
}
Write-Host 'Building Windows installer and portable exe...'
npm run dist
Write-Host ''
Write-Host 'Artifacts:'
Get-ChildItem dist/*.exe | Format-Table Name, @{Name='MB'; Expression={[math]::Round($_.Length/1MB,1)}}
Write-Host 'Done. Files are in dist/.'
