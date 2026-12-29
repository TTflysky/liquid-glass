# Liquid Glass. Copyright 2026 TTflysky / tang-changxu. See LICENSE.
# Run in the installed skill directory. No administrator privileges or login tasks.
[CmdletBinding()]
param(
    [string]$Name = 'Liquid Glass',
    [string]$LauncherDirectory = (Join-Path $env:LOCALAPPDATA 'LiquidGlass\Launcher'),
    [string]$ShortcutDirectory = [Environment]::GetFolderPath('Desktop')
)
$ErrorActionPreference = 'Stop'
if ($Name.IndexOfAny([IO.Path]::GetInvalidFileNameChars()) -ge 0 -or $Name -match '^\s*$') {
    throw 'Invalid shortcut name.'
}
$node = (Get-Command node.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
if ([int](& $node -p 'parseInt(process.versions.node,10)') -lt 20) { throw 'Node.js 20+ required.' }
$compiler = Join-Path $env:SystemRoot 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (!(Test-Path -LiteralPath $compiler)) {
    $compiler = Join-Path $env:SystemRoot 'Microsoft.NET\Framework\v4.0.30319\csc.exe'
}
$studio = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot 'studio.cjs')).Path
$icon = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\assets\liquid-glass.ico')).Path
$source = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot 'StudioLauncher.cs')).Path
$launcherFolder = [IO.Directory]::CreateDirectory($LauncherDirectory).FullName
$shortcuts = (Resolve-Path -LiteralPath $ShortcutDirectory).Path
$exe = Join-Path $launcherFolder 'LiquidGlass-1.2.0.exe'
$link = Join-Path $shortcuts ($Name + '.lnk')
$wsh = New-Object -ComObject WScript.Shell
$shortcut = $wsh.CreateShortcut($link)
if ((Test-Path -LiteralPath $link) -and $shortcut.TargetPath -ne $exe) {
    throw 'A different shortcut already uses this name. Choose another name.'
}
if (Test-Path -LiteralPath $exe) {
    if (!(Test-Path -LiteralPath $link) -or $shortcut.TargetPath -ne $exe) {
        throw 'Please use a new launcher folder. An unrelated executable may be present.'
    }
} else {
    & $compiler /nologo /target:winexe /optimize+ /codepage:65001 /reference:System.Windows.Forms.dll "/win32icon:$icon" "/out:$exe" $source
    if ($LASTEXITCODE -ne 0) { throw 'Cannot compile the Windows launcher.' }
}
$shortcut.TargetPath = $exe
$shortcut.Arguments = '"' + $node + '" "' + $studio + '"'
$shortcut.IconLocation = $icon + ',0'
$shortcut.WorkingDirectory = $PSScriptRoot
$shortcut.Description = 'Liquid Glass - CSS studio and local skill library'
$shortcut.Save()
$check = $wsh.CreateShortcut($link)
if ($check.TargetPath -ne $exe -or $check.Arguments -ne $shortcut.Arguments -or
    $check.IconLocation.Replace(', ', ',') -ne ($icon + ',0')) {
    throw 'Could not verify shortcut.'
}
Write-Output $link
