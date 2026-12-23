$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
foreach ($f in 'extension.js','view.js','shortcuts.js','lookup.js','hierarchy.js') { node --check $f; if ($LASTEXITCODE) {throw 'Syntax error'} }
$pkg=Get-Content -Raw package.json | ConvertFrom-Json -AsHashtable
$spec=Get-Content -Raw keys.json | ConvertFrom-Json -AsHashtable
foreach ($k in $spec.Keys) { $pkg.contributes[$k]=$spec[$k] }
$pkg.version='1.3.4'
$pkg | ConvertTo-Json -Depth 32 | Set-Content -LiteralPath package.json -Encoding utf8NoBOM
foreach ($f in 'package.json','theme.json','preferences.json') { Get-Content $f -Raw | ConvertFrom-Json | Out-Null }
$dest=Join-Path $PSScriptRoot 'si-workbench.vsix'
$stream=[IO.File]::Open($dest,[IO.FileMode]::Create)
$zip=[IO.Compression.ZipArchive]::new($stream,[IO.Compression.ZipArchiveMode]::Create)
try {
[IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,(Join-Path $PSScriptRoot 'LICENSE'),'extension/LICENSE.txt') | Out-Null
foreach ($f in 'extension.vsixmanifest','[Content_Types].xml','package.json','theme.json','extension.js','shortcuts.js','lookup.js','hierarchy.js','view.js','view.css') {
$entry=if ($f -match '\.(xml|vsixmanifest)$') {$f} else {"extension/$f"}
[IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,(Join-Path $PSScriptRoot $f),$entry) | Out-Null
}
} finally {$zip.Dispose(); $stream.Dispose()}
Get-FileHash $dest | Select-Object -ExpandProperty Hash
