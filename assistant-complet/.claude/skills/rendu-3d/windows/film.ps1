# Rend les plans l'un après l'autre. À copier dans le dossier du film, à côté de scene.py. Régler les trois lignes ci-dessous.
$T = $PSScriptRoot
$Blender = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
$Plans = @('macro', 'orbite', 'final')

# Veille : valeur lue, coupée, puis remise à la fin (vérifier avec powercfg /query la première fois)
$avant = (powercfg /query SCHEME_CURRENT SUB_SLEEP STANDBYIDLE | Select-String '0x[0-9a-f]+' | Select-Object -Last 2)[0].Matches.Value
powercfg /change standby-timeout-ac 0
Set-Location $T
foreach ($p in $Plans) {
  # arguments de la scène, à adapter : dossier, mode, première image, échantillons, taille en %, plan
  & $Blender -b --factory-startup -P scene.py -- $T anim 1 96 100 $p *>> "$T\film.log"
  "PLAN FINI $p $(Get-Date)" | Out-File -Append "$T\etat.txt"
}
powercfg /change standby-timeout-ac ([int]([Convert]::ToInt32($avant, 16) / 60))
"TOUT FINI $(Get-Date)" | Out-File -Append "$T\etat.txt"
