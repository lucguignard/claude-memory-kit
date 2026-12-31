# Accès à distance

## Du téléphone à l'assistant

`outils/services/installe.sh acces` garde `claude remote-control` allumé sur le serveur. La session apparaît dans l'app Claude et sur claude.ai/code, sous le nom choisi dans `outils/reglages.env`.

En terminal : `ssh -t mon-serveur ./c` après avoir copié `outils/acces/c` dans ton dossier personnel. Le chemin explicite est nécessaire : `~/.local/bin` n'est pas dans le PATH d'une commande passée à SSH.

## Tailscale

Un réseau privé entre tes appareils, sans ouvrir de port sur la box. Installer l'application partout avec le même compte.

- Avec droits administrateur : installation normale (tailscale.com/download).
- Sans : déposer `tailscale` et `tailscaled` dans `~/.local/bin`, puis `outils/services/installe.sh tailscale`. Dans ce mode, le programme écoute ailleurs que d'habitude et la commande `tailscale` seule ne le trouve pas. **Utiliser `outils/acces/ts` à la place** : il marche dans les deux cas.
- Toujours sans droits administrateur, SSH vers une autre machine passe par `ProxyCommand` (ligne prête dans `outils/acces/config-ssh.exemple`), sinon délai dépassé.
- Une fois connecté, `loginctl enable-linger $USER` garde tes services allumés sans session ouverte (peut demander l'administrateur).

`outils/acces/ssh-reseau-local.sh` ouvre SSH au seul réseau de la maison (pare-feu ufw). Fichiers : WinSCP ou tout client SFTP, sur l'adresse Tailscale, nom d'utilisateur en minuscules.

## Piloter le PC Windows (`ssh pc`)

Dans un terminal administrateur (Windows+X). Les commandes suivent la procédure habituelle d'OpenSSH sous Windows ; en cas d'écart, la documentation de Microsoft fait foi :

```powershell
Add-WindowsCapability -Online -Name OpenSSH.Server~~~~0.0.1.0
Set-Service sshd -StartupType Automatic; Start-Service sshd
Set-NetFirewallRule -Name OpenSSH-Server-In-TCP -RemoteAddress 100.64.0.0/10
```

- Clé publique du serveur : dans `C:\ProgramData\ssh\administrators_authorized_keys` pour un compte administrateur, sinon dans `.ssh\authorized_keys`. Puis `PasswordAuthentication no` dans `C:\ProgramData\ssh\sshd_config` et `Restart-Service sshd`. Tester la clé avant de couper le mot de passe.
- La règle de pare-feu n'accepte que les adresses Tailscale.
- Guillemets impossibles à faire passer ? Envoyer le script encodé : `powershell -EncodedCommand` attend du base64 de texte UTF-16LE.
- Une session SSH ne voit pas le bureau : une fenêtre lancée ainsi reste invisible.
- Annuler : `Stop-Service sshd; Remove-WindowsCapability -Online -Name OpenSSH.Server~~~~0.0.1.0`.

## Piloter le Mac (`ssh mac`)

Réglages > Général > Partage > Session à distance, limitée à ton compte, puis `ssh-copy-id`. Un Mac en veille ne répond pas ; le réglage « Réactiver pour l'accès au réseau » est une piste que nous n'avons pas essayée.

Noms `pc` et `mac` : `~/.ssh/config`, modèle dans `outils/acces/config-ssh.exemple`. `scripts/controle-machines.sh` dit qui répond. L'assistant n'éteint jamais une machine sans vérifier que personne ne s'en sert.
