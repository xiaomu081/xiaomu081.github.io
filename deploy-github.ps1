# 把 cpp-python-blog 发布到 GitHub Pages
# 用法：把令牌写进 ../gh-token.txt（一行，只有令牌），然后执行：
#   pwsh -File .\deploy-github.ps1
param(
    [string]$TokenFile = (Join-Path (Split-Path $PSScriptRoot -Parent) 'gh-token.txt'),
    [string]$RepoName  = ''
)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot

if (-not (Test-Path -LiteralPath $TokenFile)) { throw "找不到令牌文件：$TokenFile" }
$token = (Get-Content -LiteralPath $TokenFile -Raw).Trim()
if ($token -notmatch '^(ghp_|github_pat_)') { throw "令牌格式不对，应形如 ghp_xxx 或 github_pat_xxx" }

$H = @{
    Authorization          = "token $token"
    'User-Agent'           = 'ps-blog-deploy'
    Accept                 = 'application/vnd.github+json'
    'X-GitHub-Api-Version' = '2022-11-28'
}

function Api($Method, $Path, $Body) {
    $uri = if ($Path -like 'http*') { $Path } else { "https://api.github.com$Path" }
    $p = @{ Uri = $uri; Headers = $H; Method = $Method; ContentType = 'application/json; charset=utf-8' }
    if ($null -ne $Body) { $p.Body = ([Text.Encoding]::UTF8.GetBytes(($Body | ConvertTo-Json -Depth 8 -Compress))) }
    Invoke-RestMethod @p
}

# 1. 身份
$me = Api Get '/user' $null
$login = $me.login
Write-Host "账号：$login" -ForegroundColor Cyan

# 2. 选仓库名：优先根站 <login>.github.io，被占用则用 blog
if (-not $RepoName) {
    $candidates = @("$login.github.io", 'blog')
    foreach ($c in $candidates) {
        try { Api Get "/repos/$login/$c" $null | Out-Null; Write-Host "仓库 $c 已存在，复用" -ForegroundColor Yellow; $RepoName = $c; break }
        catch { if ($_.Exception.Response.StatusCode.value__ -eq 404) { $RepoName = $c; break } else { throw } }
    }
}
Write-Host "目标仓库：$login/$RepoName" -ForegroundColor Cyan

# 3. 建仓库（已存在就跳过）
try {
    Api Post '/user/repos' @{ name = $RepoName; private = $false; has_issues = $true; has_wiki = $false; auto_init = $false; description = 'C++ 与 Python 的代码笔记' } | Out-Null
    Write-Host '仓库已创建' -ForegroundColor Green
} catch {
    if ($_.ErrorDetails.Message -match 'already exists') { Write-Host '仓库已存在，继续' -ForegroundColor Yellow } else { throw }
}

# 4. 上传全部文件
$branch = 'main'
$skip = '\\(\.git|\.github)\\'
$files = Get-ChildItem -LiteralPath $root -Recurse -File |
    Where-Object { $_.FullName -notmatch $skip -and $_.Name -notlike '_*' -and $_.Extension -ne '.png' }
$ok = 0
foreach ($f in $files) {
    $rel = $f.FullName.Substring($root.Length + 1).Replace('\', '/')
    $bytes = [IO.File]::ReadAllBytes($f.FullName)
    if ($bytes.Length -eq 0) { $bytes = [Text.Encoding]::UTF8.GetBytes("`n") }   # 空文件补一个换行
    $body = @{
        message = "add: $rel"
        content = [Convert]::ToBase64String($bytes)
        branch  = $branch
    }
    # 已存在则带上 sha 做更新
    try {
        $ex = Api Get "/repos/$login/$RepoName/contents/$([uri]::EscapeDataString($rel))?ref=$branch" $null
        if ($ex.sha) { $body.sha = $ex.sha; $body.message = "update: $rel" }
    } catch { }
    Api Put "/repos/$login/$RepoName/contents/$([uri]::EscapeDataString($rel))" $body | Out-Null
    Write-Host "  ↑ $rel ($($bytes.Length) B)" -ForegroundColor DarkGray
    $ok++
}
Write-Host "已上传 $ok 个文件" -ForegroundColor Green

# 5. 开启 Pages
$pagesBody = @{ source = @{ branch = $branch; path = '/' } }
try {
    Api Post "/repos/$login/$RepoName/pages" $pagesBody | Out-Null
    Write-Host 'Pages 已开启' -ForegroundColor Green
} catch {
    Api Put "/repos/$login/$RepoName/pages" $pagesBody | Out-Null
    Write-Host 'Pages 已更新' -ForegroundColor Yellow
}

# 6. 等构建
$url = "https://$login.github.io" + $(if ($RepoName -eq "$login.github.io") { '/' } else { "/$RepoName/" })
Write-Host "`n站点地址：$url" -ForegroundColor Cyan
for ($i = 0; $i -lt 20; $i++) {
    Start-Sleep -Seconds 6
    try {
        $st = Api Get "/repos/$login/$RepoName/pages/builds/latest" $null
        Write-Host ("  构建状态：" + $st.status)
        if ($st.status -eq 'built') { break }
    } catch { Write-Host '  构建排队中…' }
    if ($i -eq 19) { Write-Host '  构建时间偏长，稍后刷新页面即可' }
}
Write-Host "`n完成。打开 $url 看看。" -ForegroundColor Green
Write-Host "记得删掉令牌文件：$TokenFile" -ForegroundColor Yellow