$ErrorActionPreference = 'Stop'

$nativeRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$outputDirectory = Join-Path $nativeRoot 'bin'
$sourceFile = Join-Path $nativeRoot 'WinBioCapture.cs'
$compilerCandidates = @(
    (Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'),
    (Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe'),
    (Join-Path $env:WINDIR 'Microsoft.NET\Framework\v3.5\csc.exe')
)
$compilerPath = $compilerCandidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1

if (-not $compilerPath) {
    throw 'The .NET Framework C# compiler (csc.exe) is missing.'
}

New-Item -ItemType Directory -Path $outputDirectory -Force | Out-Null
$exePath = Join-Path $outputDirectory 'WinBioCapture.exe'

& $compilerPath /nologo /target:exe /platform:x64 /optimize+ /r:System.Windows.Forms.dll /r:System.Drawing.dll "/out:$exePath" $sourceFile
if ($LASTEXITCODE -ne 0) { throw "WinBio capture helper compilation failed with exit code $LASTEXITCODE." }

Write-Output "Built $exePath"
