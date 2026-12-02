#!/bin/sh
set -eu
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$ROOT"
DOCKER=${DOCKER:-/Applications/Docker.app/Contents/Resources/bin/docker}
KUBECTL=${KUBECTL:-/Applications/Docker.app/Contents/Resources/bin/kubectl}

if [ ! -f .env ]; then
  printf 'Falta .env. Cópialo desde .env.example y configura las contraseñas.\n' >&2
  exit 1
fi

"$KUBECTL" apply -f k8s/namespace.yaml
"$KUBECTL" -n registro-tareas create secret generic db-credentials --from-env-file=.env --dry-run=client -o yaml | "$KUBECTL" apply -f -
"$DOCKER" build -t registro-tareas/api:1.0 ./api
"$KUBECTL" apply -f k8s/mysql.yaml
"$KUBECTL" -n registro-tareas rollout status statefulset/mysql --timeout=240s
mkdir -p .local
"$KUBECTL" -n registro-tareas exec mysql-0 -- cat /var/lib/mysql/public_key.pem > .local/k8s-mysql-public-key.pem
"$KUBECTL" -n registro-tareas create secret generic mysql-auth --from-file=mysql-public-key.pem=.local/k8s-mysql-public-key.pem --dry-run=client -o yaml | "$KUBECTL" apply -f -
"$KUBECTL" apply -f k8s/api.yaml
"$KUBECTL" apply -f k8s/nginx.yaml
"$KUBECTL" -n registro-tareas rollout status deployment/api --timeout=180s
"$KUBECTL" -n registro-tareas rollout status deployment/nginx --timeout=120s
printf '\nAplicación: http://localhost:30080\n'
