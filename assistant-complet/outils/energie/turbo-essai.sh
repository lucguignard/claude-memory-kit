#!/bin/sh
# Active le turbo jusqu'au prochain redémarrage (pour un test), sans toucher aux réglages TLP. À lancer : sudo sh turbo-essai.sh
echo 0 > /sys/devices/system/cpu/intel_pstate/no_turbo && echo "Turbo actif pour l'essai : no_turbo=$(cat /sys/devices/system/cpu/intel_pstate/no_turbo)"
