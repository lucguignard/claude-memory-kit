#!/bin/bash
# Tue les Chrome headless de Playwright (~/.cache/ms-playwright) orphelins :
#  - tous ceux qui tournent depuis plus de MAX_AGE secondes
#  - tous, si la mémoire disponible passe sous MIN_AVAIL_MB
# Ne touche jamais au navigateur normal (seul le chemin ms-playwright est visé).
MAX_AGE=${MAX_AGE:-1200}
MIN_AVAIL_MB=${MIN_AVAIL_MB:-2048}
avail=$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo)
ps -u "$(id -u)" -o pid=,etimes=,comm=,args= | awk '$3 ~ /^chrom/ && /\/ms-playwright\//' | while read -r pid age comm args; do
  if [ "$avail" -lt "$MIN_AVAIL_MB" ] || [ "$age" -gt "$MAX_AGE" ]; then
    kill -9 "$pid" 2>/dev/null && logger -t playwright-reaper "killed $pid (age ${age}s, avail ${avail}MB)"
  fi
done
exit 0
