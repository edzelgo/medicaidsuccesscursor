# Quick prerequisite check before deploying Medicaid Success
Write-Host "Medicaid Success — deploy prerequisites" -ForegroundColor Cyan
Write-Host ""

$tools = @(
  @{ Name = "node"; Cmd = "node -v" },
  @{ Name = "npm"; Cmd = "npm -v" },
  @{ Name = "git"; Cmd = "git --version" },
  @{ Name = "supabase"; Cmd = "supabase --version" }
)

$missing = @()
foreach ($t in $tools) {
  try {
    $out = Invoke-Expression $t.Cmd 2>$null
    Write-Host ("[OK] {0}: {1}" -f $t.Name, ($out | Select-Object -First 1)) -ForegroundColor Green
  } catch {
    Write-Host ("[MISSING] {0}" -f $t.Name) -ForegroundColor Red
    $missing += $t.Name
  }
}

Write-Host ""
if ($missing.Count -gt 0) {
  Write-Host "Install missing tools, then follow docs/deploy.md" -ForegroundColor Yellow
  exit 1
}

Write-Host "All CLI tools found. Next: read docs/deploy.md" -ForegroundColor Green
exit 0
