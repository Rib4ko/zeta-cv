#!/usr/bin/env bash
# Queue for HyperFrames commands: at most two at once, so the computer does not run out of memory.
q="$(cd "$(dirname "$0")" && pwd)/.queue"; mkdir -p "$q"
while :; do
  for n in 1 2; do
    find "$q/$n" -maxdepth 0 -mmin +12 -exec rmdir {} \; 2>/dev/null
    if mkdir "$q/$n" 2>/dev/null; then slot="$q/$n"; break 2; fi
  done
  sleep 2
done
trap 'rmdir "$slot" 2>/dev/null' EXIT
npx hyperframes "$@"
