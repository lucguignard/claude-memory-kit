# Lance film.ps1 dans un processus qui survit à la fin de la session SSH.
$T = if ($env:RENDU) { $env:RENDU } else { 'C:\Rendu3D\mon-film' }
Remove-Item "$T\etat.txt", "$T\film.log" -ErrorAction SilentlyContinue
$r = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{CommandLine="powershell -NoProfile -ExecutionPolicy Bypass -File $T\film.ps1"}
"pid $($r.ProcessId) code $($r.ReturnValue)"
