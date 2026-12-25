$ErrorActionPreference='Stop'
$src=Split-Path $PSScriptRoot -Parent
$root=Join-Path $src 'release'
$version=(Get-Content -LiteralPath "$src\package.json" -Raw | ConvertFrom-Json).version
$name="VSCode-SourceInsight-$version-Windows"
$stage=Join-Path $root $name
$f=Join-Path $stage 'files'
$parser=Join-Path $f 'jsonc'
$dep=Join-Path $src 'third_party\jsonc-parser'
$utf8=[Text.UTF8Encoding]::new($false)
New-Item -ItemType Directory -Path "$parser\impl" -Force | Out-Null
foreach ($cmd in 'Install.cmd','Restore.cmd'){
 $content=([IO.File]::ReadAllText("$PSScriptRoot\$cmd") -replace "\r?\n","`r`n").TrimEnd()+"`r`n"
 [IO.File]::WriteAllText("$stage\$cmd",$content,[Text.Encoding]::ASCII)
}
Copy-Item -LiteralPath "$PSScriptRoot\setup.cjs" -Destination $f -Force
$payload=@('si-workbench.vsix','vscode-mode-picker.vsix','nexus-startup-view.vsix','nexus-quick-access.vsix','preferences.json')
foreach($n in $payload){Copy-Item -LiteralPath "$src\$n" -Destination $f -Force}
$payload+='terminal-settings.json'
Copy-Item -LiteralPath "$PSScriptRoot\terminal-settings.json" -Destination $f -Force
Copy-Item -LiteralPath "$dep\LICENSE.md","$dep\main.js" -Destination $parser -Force
foreach($m in 'edit','format','parser','scanner','string-intern'){Copy-Item -LiteralPath "$dep\impl\$m.js" -Destination "$parser\impl" -Force}
$hashes=[ordered]@{}
foreach($n in $payload){$hashes[$n]=(Get-FileHash -LiteralPath "$f\$n").Hash.ToLowerInvariant()}
[IO.File]::WriteAllText("$f\checksums.json",($hashes | ConvertTo-Json),$utf8)
$doc=[IO.File]::ReadAllText("$PSScriptRoot\Installation.txt")
[IO.File]::WriteAllText("$stage\Installation.txt",($doc -replace "\r?\n","`r`n"),[Text.UTF8Encoding]::new($true))
Copy-Item -LiteralPath "$src\Shortcuts.md" -Destination $stage -Force
Copy-Item -LiteralPath "$src\LICENSE" -Destination "$stage\LICENSE.txt" -Force
$z=Join-Path $root "$name.zip"
$archive=[IO.Compression.ZipArchive]::new([IO.File]::Open($z,[IO.FileMode]::Create),[IO.Compression.ZipArchiveMode]::Create)
try{
 foreach($item in (Get-ChildItem $stage -File -Recurse)){
  $rel=[IO.Path]::GetRelativePath($stage,$item.FullName).Replace('\','/')
  if($rel -notmatch '^(Install\.cmd|Restore\.cmd|Installation\.txt|Shortcuts\.md|LICENSE\.txt|files/(setup\.cjs|(si-workbench|nexus-quick-access|nexus-startup-view|vscode-mode-picker)\.vsix|(preferences|terminal-settings|checksums)\.json|jsonc/(LICENSE\.md|main\.js|impl/(edit|format|parser|scanner|string-intern)\.js)))$'){throw "Unexpected file $rel"}
  [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive,$item.FullName,$rel)|Out-Null
 }
}finally{$archive.Dispose()}
Get-Item $z | Format-List FullName,Length
Get-FileHash $z | Select-Object -ExpandProperty Hash
