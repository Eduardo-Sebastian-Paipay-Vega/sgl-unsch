#!/usr/bin/env bash
# T-08: empaqueta la web con OpenNext desde WSL (Linux), sin desplegar.
# Uso (desde PowerShell):  wsl bash scripts/empaquetar-opennext-wsl.sh
# Copia el repo a un directorio ext4 de WSL porque `.open-next` falla con "Access is denied"
# sobre /mnt/c, instala dependencias, empaqueta y mide con `wrangler deploy --dry-run`.
set -euo pipefail

ORIGEN="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DESTINO="${OPENNEXT_WORKDIR:-$HOME/sgl-unsch-opennext}"

command -v node >/dev/null || { echo "Falta Node 22 en WSL." >&2; exit 1; }
command -v pnpm >/dev/null || { echo "Falta pnpm 11 en WSL (corepack enable)." >&2; exit 1; }

mkdir -p "$DESTINO"
rsync -a --delete \
  --exclude node_modules --exclude .git --exclude .next --exclude .open-next --exclude dist \
  "$ORIGEN"/ "$DESTINO"/

cd "$DESTINO"
pnpm install --frozen-lockfile
pnpm --filter @sgl-unsch/contracts run build
pnpm --filter @sgl-unsch/web run build:cloudflare
(cd apps/web && pnpm exec wrangler deploy --dry-run --outdir "$DESTINO/opennext-dryrun")
echo "Paquete OpenNext verificado en $DESTINO/apps/web/.open-next (no se desplegó nada)."
