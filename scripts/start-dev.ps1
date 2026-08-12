param(
  [int]$Port = 3003,
  [switch]$CheckOnly
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)

function Write-Step {
  param([string]$Message)
  Write-Host "==> $Message" -ForegroundColor Cyan
}

function Test-CommandExists {
  param([string]$Name)
  return $null -ne (Get-Command $Name -ErrorAction SilentlyContinue)
}

function Get-AvailablePort {
  param([int]$PreferredPort)

  $listeners = [System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()
  $usedPorts = @{}

  foreach ($listener in $listeners) {
    $usedPorts[$listener.Port] = $true
  }

  for ($candidate = $PreferredPort; $candidate -lt ($PreferredPort + 20); $candidate++) {
    if (-not $usedPorts.ContainsKey($candidate)) {
      return $candidate
    }
  }

  throw "无法找到可用端口，请手动关闭占用端口后重试。"
}

function Ensure-EnvFile {
  param(
    [string]$EnvPath,
    [string]$ExamplePath
  )

  if (Test-Path $EnvPath) {
    return
  }

  if (Test-Path $ExamplePath) {
    Copy-Item -LiteralPath $ExamplePath -Destination $EnvPath
    throw "已根据 .env.example 生成 .env.local，请先填写 OPENAI_API_KEY 后重新启动。"
  }

  throw "缺少 .env.local，且未找到 .env.example。"
}

function Get-EnvValue {
  param(
    [string]$Path,
    [string]$Key
  )

  $line = Get-Content -Encoding utf8 $Path |
    Where-Object { $_ -match "^\s*$Key\s*=" } |
    Select-Object -First 1

  if (-not $line) {
    return $null
  }

  return ($line -replace "^\s*$Key\s*=\s*", '').Trim()
}

$repoRoot = Resolve-Path (Join-Path $PSScriptRoot '..')
Set-Location $repoRoot

$envFile = Join-Path $repoRoot '.env.local'
$exampleFile = Join-Path $repoRoot '.env.example'

Write-Step "检查运行环境"

if (-not (Test-CommandExists 'node')) {
  throw "未找到 node，请先安装 Node.js 20+。"
}

if (-not (Test-CommandExists 'npm')) {
  throw "未找到 npm，请先安装 Node.js/npm。"
}

Ensure-EnvFile -EnvPath $envFile -ExamplePath $exampleFile

$apiKey = Get-EnvValue -Path $envFile -Key 'OPENAI_API_KEY'
if (-not $apiKey) {
  throw ".env.local 中缺少 OPENAI_API_KEY。"
}

$needsInstall =
  -not (Test-Path (Join-Path $repoRoot 'node_modules')) -or
  -not (Test-Path (Join-Path $repoRoot 'node_modules\next\package.json')) -or
  -not (Test-Path (Join-Path $repoRoot 'node_modules\openai\package.json'))

if ($needsInstall) {
  Write-Step "安装依赖"
  & npm.cmd install
  if ($LASTEXITCODE -ne 0) {
    throw "npm install 执行失败。"
  }
} else {
  Write-Step "依赖已就绪"
}

$resolvedPort = Get-AvailablePort -PreferredPort $Port
$url = "http://localhost:$resolvedPort"

Write-Host ""
Write-Host "项目目录: $repoRoot" -ForegroundColor DarkGray
Write-Host "访问地址: $url" -ForegroundColor Green
Write-Host "环境文件: .env.local" -ForegroundColor DarkGray

if ($CheckOnly) {
  Write-Host ""
  Write-Host "检查完成，未启动开发服务器。" -ForegroundColor Yellow
  exit 0
}

Write-Host ""
Write-Step "启动 Next.js 开发服务器"
& npm.cmd run dev -- --hostname 0.0.0.0 --port $resolvedPort
exit $LASTEXITCODE
