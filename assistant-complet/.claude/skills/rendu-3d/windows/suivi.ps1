# Où en est le rendu : images réelles (plus de 1 ko), plans finis, dernières erreurs.
$T = if ($env:RENDU) { $env:RENDU } else { 'C:\Rendu3D\mon-film' }
$n = (Get-ChildItem "$T\frames" -Recurse -Filter *.png -ErrorAction SilentlyContinue | Where-Object { $_.Length -gt 1024 }).Count
"images $n"; Get-Content "$T\etat.txt" -ErrorAction SilentlyContinue
Get-Content "$T\film.log" -Tail 400 -ErrorAction SilentlyContinue | Select-String 'Traceback|Error:' | Select-Object -Last 3
