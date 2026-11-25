$out = "SERVER_MAP.txt"
"===== SERVER FILES =====" | Out-File $out -Encoding utf8
Get-ChildItem server\src, server\tests -Recurse -File | ForEach-Object { (Resolve-Path -Relative $_.FullName) } | Out-File $out -Append -Encoding utf8
"`n===== API ENDPOINTS (METHOD path [roles]) =====" | Out-File $out -Append -Encoding utf8
$prefixes = @{}
$appText = Get-Content server\src\app.ts -Raw
foreach ($m in [regex]::Matches($appText, 'app\.use\(\s*"(/api/[^"]+)"\s*,\s*(\w+)\s*\)')) { $prefixes[$m.Groups[2].Value] = $m.Groups[1].Value }
Get-ChildItem server\src\modules -Recurse -File -Filter *.routes.ts | ForEach-Object {
  $text = Get-Content $_.FullName -Raw
  $imp = [regex]::Match($text, 'export default (\w+)').Groups[1].Value
  "`n--- $(Resolve-Path -Relative $_.FullName) ---" | Out-File $out -Append -Encoding utf8
  foreach ($m in [regex]::Matches($text, 'router\.(get|post|put|patch|delete)\(\s*"([^"]*)"(.*?)\);', 'Singleline')) {
    $roles = [regex]::Match($m.Groups[3].Value, 'authorize\(([^)]*)\)').Groups[1].Value
    $line = "$($m.Groups[1].Value.ToUpper()) $($m.Groups[2].Value)"
    if ($roles) { $line += "   [roles: $roles]" }
    $line | Out-File $out -Append -Encoding utf8
  }
}
"`n===== ROUTE PREFIXES (app.ts) =====" | Out-File $out -Append -Encoding utf8
Select-String -Path server\src\app.ts -Pattern 'app\.use\("/api' | ForEach-Object { $_.Line.Trim() } | Out-File $out -Append -Encoding utf8
"Done: $out ($([math]::Round((Get-Item $out).Length/1KB)) KB)"
