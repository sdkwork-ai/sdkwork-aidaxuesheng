<#
.SYNOPSIS
    Persist the Windows packaging toolchain once, so every packaging run inherits it.

.DESCRIPTION
    A Windows packaging run needs three external toolchains: the .NET 10 SDK that
    publishes the C# Computer Use helper, the Visual Studio C++ build tools that
    compile the NSIS installer helper, and a Windows SDK whose x86 headers and
    libraries that C++ compile links against.

    On a machine where those are installed normally, `vswhere.exe` and PATH
    already report them and this script only confirms what it found. On a
    machine where they live in a copied or user-local layout - a Build Tools
    tree that the Visual Studio Installer never registered, an SDK extracted
    from NuGet, a second .NET runtime beside the one on PATH - the packaging
    scripts cannot discover them, and the run fails minutes in.

    This script resolves each toolchain, then writes the variables the
    packaging scripts already honour into the user environment, so a fresh
    shell (and every later packaging run) inherits them without re-exporting
    anything per run:

        DSH_DESKTOP_DOTNET_PATH          dotnet host that owns a .NET 10+ SDK
        DOTNET_ROOT                      the same SDK root
        DSH_DESKTOP_VS_INSTALLATION_PATH Visual Studio (or Build Tools) root
        DSH_DESKTOP_X86_INCLUDE_PATH     Windows SDK x86 include directories
        DSH_DESKTOP_X86_LIBRARY_PATH     Windows SDK x86 library directories

    CI images install these toolchains where `vswhere` finds them, so CI never
    needs this script; it exists for developer hosts.

.PARAMETER DotnetRoot
    Root directory holding `dotnet.exe` with a .NET 10 or newer SDK.

.PARAMETER VisualStudioPath
    Visual Studio / Build Tools root containing `VC\Auxiliary\Build\vcvars32.bat`.

.PARAMETER WindowsSdkIncludePath
    Semicolon-separated include directories (`ucrt`, `shared`, `um`, `winrt`).

.PARAMETER WindowsSdkLibraryPath
    Semicolon-separated x86 library directories (`ucrt\x86`, `um\x86`).

.PARAMETER SearchRoot
    Extra directory scanned for local toolchain layouts, e.g. `D:\programs`.

.PARAMETER BuildRoot
    Short directory for packaging output. The packaged Office engine cannot open
    paths past 235 characters, and a deep checkout path overruns that once the
    engine's own tree is appended, so a short root is part of the one-time setup.

.PARAMETER Check
    Report what resolves without writing any environment variable.

.PARAMETER Scope
    `User` (default) persists for the current account; `Process` only for this shell.

.EXAMPLE
    pwsh -File apps/desktop/scripts/setup-windows-toolchain.ps1 -Check

.EXAMPLE
    pwsh -File apps/desktop/scripts/setup-windows-toolchain.ps1 -SearchRoot D:\programs
#>
param(
    [string]$DotnetRoot,
    [string]$VisualStudioPath,
    [string]$WindowsSdkIncludePath,
    [string]$WindowsSdkLibraryPath,
    [string]$BuildRoot,
    [string[]]$SearchRoot = @(),
    [switch]$Check,
    [ValidateSet('User', 'Process')]
    [string]$Scope = 'User'
)

$ErrorActionPreference = 'Stop'
$requiredSdkMajor = 10

function Write-Step([string]$Message) { Write-Host "  $Message" }
function Write-Result([string]$Name, [string]$Value) {
    if ([string]::IsNullOrWhiteSpace($Value)) { Write-Host ("  {0,-34} not found" -f $Name) -ForegroundColor Yellow }
    else { Write-Host ("  {0,-34} {1}" -f $Name, $Value) }
}

function Resolve-DotnetRoot {
    $candidates = [System.Collections.Generic.List[string]]::new()
    if ($DotnetRoot) { $candidates.Add($DotnetRoot) }
    if ($env:DSH_DESKTOP_DOTNET_PATH) { $candidates.Add((Split-Path -Parent $env:DSH_DESKTOP_DOTNET_PATH)) }
    if ($env:DOTNET_ROOT) { $candidates.Add($env:DOTNET_ROOT) }
    $onPath = Get-Command dotnet -ErrorAction SilentlyContinue
    if ($onPath) { $candidates.Add((Split-Path -Parent $onPath.Source)) }
    $candidates.Add((Join-Path $env:ProgramFiles 'dotnet'))
    foreach ($root in $SearchRoot) { $candidates.Add((Join-Path $root 'dotnet10')) }
    foreach ($candidate in $candidates | Where-Object { $_ } | Select-Object -Unique) {
        $host_ = Join-Path $candidate 'dotnet.exe'
        if (-not (Test-Path -LiteralPath $host_)) { continue }
        $sdks = & $host_ --list-sdks 2>$null
        $majors = $sdks | ForEach-Object { if ($_ -match '^(\d+)\.') { [int]$Matches[1] } }
        if ($majors -and ($majors | Where-Object { $_ -ge $requiredSdkMajor })) {
            return $candidate
        }
    }
    return $null
}

function Resolve-VisualStudioRoot {
    $candidates = [System.Collections.Generic.List[string]]::new()
    if ($VisualStudioPath) { $candidates.Add($VisualStudioPath) }
    if ($env:DSH_DESKTOP_VS_INSTALLATION_PATH) { $candidates.Add($env:DSH_DESKTOP_VS_INSTALLATION_PATH) }
    $vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio/Installer/vswhere.exe'
    if (Test-Path -LiteralPath $vswhere) {
        $located = & $vswhere -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath 2>$null
        if ($located) { $candidates.Add($located.Trim()) }
    }
    foreach ($root in $SearchRoot) { $candidates.Add((Join-Path $root 'vs-buildtools')) }
    foreach ($candidate in $candidates | Where-Object { $_ } | Select-Object -Unique) {
        if (Test-Path -LiteralPath (Join-Path $candidate 'VC/Auxiliary/Build/vcvars32.bat')) { return $candidate }
    }
    return $null
}

function Resolve-WindowsSdk {
    if ($WindowsSdkIncludePath -and $WindowsSdkLibraryPath) {
        return @{ Include = $WindowsSdkIncludePath; Library = $WindowsSdkLibraryPath }
    }
    # A registered Windows SDK ships its x86 libraries beside the headers.
    $kitsInclude = Join-Path ${env:ProgramFiles(x86)} 'Windows Kits/10/Include'
    $kitsLibrary = Join-Path ${env:ProgramFiles(x86)} 'Windows Kits/10/Lib'
    if (Test-Path -LiteralPath $kitsInclude) {
        $version = Get-ChildItem -LiteralPath $kitsInclude -Directory |
            Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName 'um/windows.h') } |
            Sort-Object Name -Descending | Select-Object -First 1
        if ($version) {
            $include = @('ucrt', 'shared', 'um', 'winrt') | ForEach-Object { Join-Path $version.FullName $_ }
            $library = @('ucrt', 'um') | ForEach-Object { Join-Path (Join-Path $kitsLibrary $version.Name) "$_/x86" }
            if (($library | Where-Object { Test-Path -LiteralPath $_ }).Count -eq 2) {
                return @{ Include = ($include -join ';'); Library = ($library -join ';') }
            }
        }
    }
    # A NuGet-extracted SDK layout keeps headers and per-architecture libraries in separate packages.
    foreach ($root in $SearchRoot) {
        if (-not (Test-Path -LiteralPath $root)) { continue }
        $includePackage = Get-ChildItem -LiteralPath $root -Directory -Filter 'win-sdk-cpp*' -ErrorAction SilentlyContinue |
            ForEach-Object { Get-ChildItem -LiteralPath (Join-Path $_.FullName 'c/Include') -Directory -ErrorAction SilentlyContinue } |
            Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName 'um/windows.h') } |
            Sort-Object Name -Descending | Select-Object -First 1
        if (-not $includePackage) { continue }
        $include = @('ucrt', 'shared', 'um', 'winrt') | ForEach-Object { Join-Path $includePackage.FullName $_ }
        $libraryPackage = Get-ChildItem -LiteralPath $root -Directory -Filter 'win-sdk-cpp*' -ErrorAction SilentlyContinue |
            Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName 'c/um/x86') } |
            Select-Object -First 1
        if (-not $libraryPackage) { continue }
        $library = @((Join-Path $libraryPackage.FullName 'c/ucrt/x86'), (Join-Path $libraryPackage.FullName 'c/um/x86'))
        return @{ Include = ($include -join ';'); Library = ($library -join ';') }
    }
    return $null
}

Write-Host 'Windows packaging toolchain' -ForegroundColor Cyan

$dotnet = Resolve-DotnetRoot
$visualStudio = Resolve-VisualStudioRoot
$sdk = Resolve-WindowsSdk

Write-Result 'DSH_DESKTOP_DOTNET_PATH' $(if ($dotnet) { Join-Path $dotnet 'dotnet.exe' })
Write-Result 'DSH_DESKTOP_VS_INSTALLATION_PATH' $visualStudio
Write-Result 'DSH_DESKTOP_X86_INCLUDE_PATH' $(if ($sdk) { $sdk.Include })
Write-Result 'DSH_DESKTOP_X86_LIBRARY_PATH' $(if ($sdk) { $sdk.Library })
if ($BuildRoot) { Write-Result 'DSH_DESKTOP_BUILD_ROOT' $BuildRoot }

if (-not $dotnet) {
    Write-Host "  .NET $requiredSdkMajor SDK not found: install it (winget install Microsoft.DotNet.SDK.10) or pass -DotnetRoot." -ForegroundColor Yellow
}
if (-not $visualStudio) {
    Write-Host '  Visual Studio C++ build tools not found: install "Desktop development with C++" or pass -VisualStudioPath.' -ForegroundColor Yellow
}
if (-not $sdk) {
    Write-Host '  Windows SDK x86 headers/libraries not found: install the Windows 10/11 SDK or pass -WindowsSdkIncludePath/-WindowsSdkLibraryPath.' -ForegroundColor Yellow
}

if ($Check) {
    Write-Host '  -Check: nothing written.' -ForegroundColor Cyan
    if ($dotnet -and $visualStudio -and $sdk) { exit 0 } else { exit 1 }
}

$target = if ($Scope -eq 'User') { 'User' } else { 'Process' }
function Set-Persisted([string]$Name, [string]$Value) {
    if ([string]::IsNullOrWhiteSpace($Value)) { return }
    [Environment]::SetEnvironmentVariable($Name, $Value, $target)
    Set-Item -Path "env:$Name" -Value $Value
    Write-Step "set $Name"
}

Set-Persisted 'DSH_DESKTOP_DOTNET_PATH' $(if ($dotnet) { Join-Path $dotnet 'dotnet.exe' })
Set-Persisted 'DOTNET_ROOT' $dotnet
Set-Persisted 'DSH_DESKTOP_VS_INSTALLATION_PATH' $visualStudio
Set-Persisted 'DSH_DESKTOP_X86_INCLUDE_PATH' $(if ($sdk) { $sdk.Include })
Set-Persisted 'DSH_DESKTOP_X86_LIBRARY_PATH' $(if ($sdk) { $sdk.Library })
Set-Persisted 'DSH_DESKTOP_BUILD_ROOT' $BuildRoot

# The native package scripts publish with `dotnet publish` from PATH (the C#
# helper's own npm script), and the muxer selects its SDK from the host it was
# started with, not from DOTNET_ROOT. Put the chosen root first so every
# invocation, script or child process, resolves the same SDK.
if ($dotnet) {
    $userPath = [Environment]::GetEnvironmentVariable('PATH', $target)
    $entries = @($userPath -split ';' | Where-Object { $_ -and ($_.TrimEnd('\') -ne $dotnet.TrimEnd('\')) })
    $updated = (@($dotnet) + $entries) -join ';'
    if ($updated -ne $userPath) {
        [Environment]::SetEnvironmentVariable('PATH', $updated, $target)
        Set-Item -Path 'env:PATH' -Value $updated
        Write-Step "prepended $dotnet to PATH"
    }
}

Write-Host ("  persisted to the {0} environment; open a new shell before packaging." -f $target) -ForegroundColor Cyan
