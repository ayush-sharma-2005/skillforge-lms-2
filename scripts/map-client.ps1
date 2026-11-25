$out = "CLIENT_MAP.txt"
"===== CLIENT FILES =====" | Out-File $out -Encoding utf8
Get-ChildItem client\src -Recurse -File | ForEach-Object { (Resolve-Path -Relative $_.FullName) } | Out-File $out -Append -Encoding utf8
"`n===== CLIENT ROUTES (App.tsx) =====" | Out-File $out -Append -Encoding utf8
Select-String -Path client\src\App.tsx -Pattern 'path="|ProtectedRoute roles' | ForEach-Object { $_.Line.Trim() } | Out-File $out -Append -Encoding utf8
"`n===== SIDEBAR NAV (nav.ts) =====" | Out-File $out -Append -Encoding utf8
Get-Content client\src\components\layout\nav.ts | Out-File $out -Append -Encoding utf8
"Done: $out ($([math]::Round((Get-Item $out).Length/1KB)) KB)"
