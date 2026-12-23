#!/usr/bin/env bash
# check + snapshots, results in .preview/
cd "$(dirname "$0")/.."; rm -f .preview/done
bash ../_shared/hf.sh check --json > .preview/check.json 2>.preview/check.err
bash ../_shared/hf.sh snapshot --at "$1" > .preview/snap.txt 2>&1
echo done > .preview/done
