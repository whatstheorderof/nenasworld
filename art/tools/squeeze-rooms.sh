#!/bin/sh
# Compress each room for the web: squeeze-rooms.sh <raw-dir> <web/public/models>. Needs @gltf-transform/cli.
for f in "$1"/room-*.glb; do npx gltf-transform optimize "$f" "$2/$(basename "$f")" --compress meshopt --texture-compress false --flatten false --join false --simplify false --instance false --prune false --palette false >/dev/null || echo "failed $f"; done
