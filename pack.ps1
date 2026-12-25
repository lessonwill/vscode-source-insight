$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
foreach ($f in 'extension.js','view.js','shortcuts.js','lookup.js','hierarchy.js') { node --check $f; if ($LASTEXITCODE) {throw 'Syntax error'} }
$pkg=Get-Content -Raw package.json | ConvertFrom-Json -AsHashtable
$spec=Get-Content -Raw keys.json | ConvertFrom-Json -AsHashtable
foreach ($k in $spec.Keys) { $pkg.contributes[$k]=$spec[$k] }
$pkg.version='1.4.0'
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

# Package only published source files. Never traverse an installed profile.
$addons=[ordered]@{
 'vscode-mode-picker'=@('package.json','extension.js','page.js')
 'nexus-startup-view'=@('package.json','extension.js')
 'nexus-quick-access'=@('package.json','extension.js','catalog.js')
}
foreach($name in $addons.Keys){
 $dir=Join-Path $PSScriptRoot "addons\$name"
 $addon=Get-Content -LiteralPath "$dir\package.json" -Raw | ConvertFrom-Json
 if($addon.name -ne $name -or $addon.publisher -ne 'local-tools'){throw "Bad addon $name"}
 foreach($n in $addons[$name]){
  if($n.EndsWith('.js')){node --check "$dir\$n";if($LASTEXITCODE){throw "Invalid $name/$n"}}
 }
 $manifest=[xml][IO.File]::ReadAllText("$PSScriptRoot\extension.vsixmanifest")
 $meta=$manifest.PackageManifest.Metadata
 $meta.Identity.Id=$addon.name
 $meta.Identity.Version=$addon.version
 $meta.DisplayName=$addon.displayName
 $meta.Description.InnerText=$addon.description
 $out=Join-Path $PSScriptRoot "$name.vsix"
 $zip=[IO.Compression.ZipArchive]::new([IO.File]::Open($out,[IO.FileMode]::Create),[IO.Compression.ZipArchiveMode]::Create)
 try {
  $stream=$zip.CreateEntry('extension.vsixmanifest').Open()
  try {$manifest.Save($stream)}finally{$stream.Dispose()}
  [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,"$PSScriptRoot\[Content_Types].xml",'[Content_Types].xml')|Out-Null
  [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,"$PSScriptRoot\LICENSE",'extension/LICENSE.txt')|Out-Null
  foreach($n in $addons[$name]){[IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,"$dir\$n","extension/$n")|Out-Null}
 }finally{$zip.Dispose()}
}
