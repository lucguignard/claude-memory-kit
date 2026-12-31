#!/bin/sh
# Rétablit le turbo (après nettoyage / pâte thermique). À lancer : sudo sh turbo-on.sh
rm -f /etc/tlp.d/02-chaleur.conf
tlp start >/dev/null && echo "Turbo rétabli : no_turbo=$(cat /sys/devices/system/cpu/intel_pstate/no_turbo 2>/dev/null || echo ?)"
