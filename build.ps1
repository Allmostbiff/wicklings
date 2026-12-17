# Builds Wicklings.exe. Local folder names are left out of the finished program,
# so it can be shared without showing who built it or where.
$ErrorActionPreference = 'Stop'
$cargoHome = if ($env:CARGO_HOME) { $env:CARGO_HOME } else { Join-Path $env:USERPROFILE '.cargo' }
$flags = @("--remap-path-prefix=$env:USERPROFILE=home", "--remap-path-prefix=$cargoHome=cargo", "--remap-path-prefix=$PSScriptRoot=wicklings")
$env:CARGO_ENCODED_RUSTFLAGS = $flags -join [char]0x1f
Push-Location (Join-Path $PSScriptRoot 'desktop')
try {
    cargo build --release
    if ($LASTEXITCODE -ne 0) { throw 'The build failed.' }
} finally { Pop-Location }
Copy-Item (Join-Path $PSScriptRoot 'desktop\target\release\wicklings.exe') (Join-Path $PSScriptRoot 'Wicklings.exe') -Force
Write-Output 'Built Wicklings.exe'
