#!/bin/bash
# Retire le cahier d'Internet ; les réponses restent dans data/refs.jsonl.
ts="$(cd "$(dirname "$0")/../.." && pwd)/outils/acces/ts"
"$ts" funnel --https=10000 off
