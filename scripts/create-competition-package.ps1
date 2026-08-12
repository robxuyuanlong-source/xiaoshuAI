param(
    [string]$OutputPath = 'output/competition/xiaoshu-ai-source.zip'
)

$ErrorActionPreference = 'Stop'
$repositoryRoot = Split-Path -Parent $PSScriptRoot
$resolvedOutput = [System.IO.Path]::GetFullPath((Join-Path $repositoryRoot $OutputPath))
$stagingRoot = Join-Path $repositoryRoot "tmp/competition-package-$PID"
$bundleRoot = Join-Path $stagingRoot 'xiaoshu-ai-adult-learning'

# Assemble from an allowlist so databases, secrets, build output, browser
# sessions and runtime encryption keys cannot enter the submission by accident.
$sourceDirectories = @('src', 'public', 'scripts', 'tests', 'competition', 'docs')
$infrastructureFiles = @('Caddyfile', 'compose.yaml', 'deploy.env.example')
$rootFiles = @(
    '.dockerignore',
    '.env.example',
    '.gitignore',
    'AGENTS.md',
    'CONTRIBUTING.md',
    'DESIGN.md',
    'Dockerfile',
    'LICENSE',
    'PRODUCT.md',
    'README.md',
    'THIRD_PARTY_NOTICES.md',
    'eslint.config.mjs',
    'evaluation-cases.json',
    'next.config.ts',
    'package-lock.json',
    'package.json',
    'postcss.config.mjs',
    'tsconfig.json'
)

try {

if (Test-Path -LiteralPath $stagingRoot) {
    Remove-Item -LiteralPath $stagingRoot -Recurse -Force
}
New-Item -ItemType Directory -Path $bundleRoot -Force | Out-Null
foreach ($directory in $sourceDirectories) {
    $source = Join-Path $repositoryRoot $directory
    if (Test-Path -LiteralPath $source) {
        Copy-Item -LiteralPath $source -Destination $bundleRoot -Recurse -Force
    }
}

# Preserve the legacy introduction in the repository, but keep it out of the
# initial-submission archive so judges see only the current project name.
$legacyIntroduction = Join-Path $bundleRoot 'competition/作品简介.md'
if (Test-Path -LiteralPath $legacyIntroduction) {
    Remove-Item -LiteralPath $legacyIntroduction -Force
}
$infrastructureRoot = Join-Path $bundleRoot 'infra'
New-Item -ItemType Directory -Path $infrastructureRoot -Force | Out-Null
foreach ($file in $infrastructureFiles) {
    $source = Join-Path $repositoryRoot "infra/$file"
    if (Test-Path -LiteralPath $source) {
        Copy-Item -LiteralPath $source -Destination $infrastructureRoot -Force
    }
}
foreach ($file in $rootFiles) {
    $source = Join-Path $repositoryRoot $file
    if (Test-Path -LiteralPath $source) {
        Copy-Item -LiteralPath $source -Destination $bundleRoot -Force
    }
}

# Include only the final presentation artifacts, never QA screenshots or the
# archive being produced. The source package remains useful without Office.
$materialsRoot = Join-Path $bundleRoot 'output/competition'
New-Item -ItemType Directory -Path $materialsRoot -Force | Out-Null
foreach ($artifact in @(
    'xiaoshu-ai-preliminary-submission-final.pptx',
    'xiaoshu-ai-preliminary-submission-final.pdf'
)) {
    $source = Join-Path $repositoryRoot "output/competition/$artifact"
    if (Test-Path -LiteralPath $source) {
        Copy-Item -LiteralPath $source -Destination $materialsRoot -Force
    }
}

New-Item -ItemType Directory -Path (Split-Path -Parent $resolvedOutput) -Force | Out-Null
Compress-Archive -Path (Join-Path $bundleRoot '*') -DestinationPath $resolvedOutput -CompressionLevel Optimal -Force
Write-Output $resolvedOutput

}
finally {
    # Always drop the staging copy, otherwise repeated packaging leaves
    # tmp/competition-package-* trees behind in the repository.
    if (Test-Path -LiteralPath $stagingRoot) {
        Remove-Item -LiteralPath $stagingRoot -Recurse -Force -ErrorAction SilentlyContinue
    }
}
