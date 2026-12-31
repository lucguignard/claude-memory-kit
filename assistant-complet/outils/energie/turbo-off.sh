#!/bin/sh
# Coupe le turbo du processeur (serveur moins chaud, un peu plus lent). À lancer : sudo sh turbo-off.sh
printf 'CPU_BOOST_ON_AC=0\nCPU_BOOST_ON_BAT=0\n' > /etc/tlp.d/02-chaleur.conf
tlp start >/dev/null && echo "Turbo coupé : no_turbo=$(cat /sys/devices/system/cpu/intel_pstate/no_turbo 2>/dev/null || echo ?)"
