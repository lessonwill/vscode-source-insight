@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "ACTION=install"
if /I "%~1"=="--restore" set "ACTION=restore"
if /I "%~1"=="--self-test" set "ACTION=test"
set "PS=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"
set "KIT=%~dp0files"
if not exist "%KIT%\setup.cjs" goto unpack
if not exist "%KIT%\si-workbench.vsix" goto unpack
if not exist "%KIT%\preferences.json" goto unpack
if not exist "%KIT%\jsonc\main.js" goto unpack
echo VS Code - Source Insight 1.3.3
echo Checking Visual Studio Code...
set "CODE_HOME=%LOCALAPPDATA%\Programs\Microsoft VS Code"
call :compatible
if not errorlevel 1 goto run
set "CODE_HOME=%ProgramFiles%\Microsoft VS Code"
call :compatible
if not errorlevel 1 goto run
if defined ProgramW6432 set "CODE_HOME=%ProgramW6432%\Microsoft VS Code"
call :compatible
if not errorlevel 1 goto run
if not "%ACTION%"=="install" goto missing
set "CODE_HOME=%LOCALAPPDATA%\Programs\Microsoft VS Code"
echo Downloading the current VS Code User Setup from Microsoft...
"%PS%" -NoLogo -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop'; $ProgressPreference='SilentlyContinue'; [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; $arch=if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64' -or $env:PROCESSOR_ARCHITEW6432 -eq 'ARM64'){'arm64'}else{'x64'}; $meta=Invoke-RestMethod ('https://update.code.visualstudio.com/api/update/win32-'+$arch+'-user/stable/latest') -TimeoutSec 40; $url=[uri]$meta.url; if ($url.Scheme -ne 'https' -or $url.Host -ne 'vscode.download.prss.microsoft.com' -or $meta.sha256hash -notmatch '^[a-fA-F0-9]{64}$'){throw 'Unexpected update metadata'}; $tmp=Join-Path ([IO.Path]::GetTempPath()) ('VSCodeUserSetup-'+[guid]::NewGuid()+'.exe'); try {Invoke-WebRequest $url -UseBasicParsing -OutFile $tmp -TimeoutSec 600; $sig=Get-AuthenticodeSignature -LiteralPath $tmp; if ((Get-FileHash -LiteralPath $tmp -Algorithm SHA256).Hash -ne $meta.sha256hash -or $sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notmatch 'CN=Microsoft Corporation,'){throw 'Microsoft installer verification failed'}; $proc=Start-Process -FilePath $tmp -ArgumentList '/VERYSILENT','/NORESTART','/NOCLOSEAPPLICATIONS','/MERGETASKS=!runcode' -WindowStyle Hidden -PassThru -Wait; if ($proc.ExitCode){throw ('VS Code setup exit '+$proc.ExitCode)}}finally{if(Test-Path -LiteralPath $tmp){Remove-Item -LiteralPath $tmp -Force}}"
if errorlevel 1 goto missing
call :compatible
if errorlevel 1 goto missing
:run
set "VSCODE_DEV="
set "VSCODE_IPC_HOOK_CLI="
set "ELECTRON_RUN_AS_NODE=1"
"%CODE_HOME%\Code.exe" "%KIT%\setup.cjs" "%ACTION%"
if errorlevel 1 goto failed
set "ELECTRON_RUN_AS_NODE="
if not "%ACTION%"=="install" goto done
"%PS%" -NoLogo -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop'; $desktop=[Environment]::GetFolderPath('DesktopDirectory'); $p=Join-Path $desktop 'VS Code - Source Insight.lnk'; if (!(Test-Path -LiteralPath $p)){$s=(New-Object -ComObject WScript.Shell).CreateShortcut($p); $s.TargetPath=Join-Path $env:CODE_HOME 'Code.exe'; $s.WorkingDirectory=$env:USERPROFILE; $s.IconLocation=$s.TargetPath+',0'; $s.WindowStyle=3; $s.Save()}"
if errorlevel 1 echo Desktop shortcut unavailable. Open VS Code from the Start menu.
echo Open a source file in VS Code. Reload existing windows with Developer: Reload Window.
:done
echo Done.
if not "%ACTION%"=="test" pause
exit /b 0
:compatible
if not exist "%CODE_HOME%\Code.exe" exit /b 1
if not exist "%CODE_HOME%\bin\code.cmd" exit /b 1
"%PS%" -NoLogo -NoProfile -NonInteractive -Command "$v=(Get-Item -LiteralPath (Join-Path $env:CODE_HOME 'Code.exe')).VersionInfo.ProductVersion; if ($v -match '^(\d+\.\d+\.\d+)' -and [version]$Matches[1] -ge [version]'1.151.0'){exit 0}; exit 1"
exit /b %errorlevel%
:unpack
echo Extract the entire ZIP first. Keep the files folder next to Install.cmd.
goto failed
:missing
echo Install VS Code 1.151.0 or newer from https://code.visualstudio.com/ and try again.
:failed
echo Could not finish. See messages above.
if not "%ACTION%"=="test" pause
exit /b 1
