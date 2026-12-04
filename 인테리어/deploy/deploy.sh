#!/usr/bin/env bash
# VPS에서 실행: 최신 코드를 받아 웹 루트로 복사하고 nginx를 다시 읽는다.
#   처음:  bash deploy/deploy.sh --no-pull   (clone 직후)
#   이후:  bash deploy/deploy.sh
#   경로 변경:  WEB_ROOT=/srv/www/interior bash deploy/deploy.sh
set -euo pipefail
WEB_ROOT="${WEB_ROOT:-/var/www/interior-pm}"
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

if [[ "${1:-}" != "--no-pull" ]]; then
  git -C "$SRC" pull --ff-only
fi

sudo mkdir -p "$WEB_ROOT"
# 앱 실행에 필요한 파일만 복사 (테스트·배포 스크립트·문서는 제외), 지워진 파일은 서버에서도 삭제
sudo rsync -a --delete --exclude 'deploy/' --exclude 'tests/' --exclude 'README.md' "$SRC"/ "$WEB_ROOT"/
sudo chmod -R a+rX "$WEB_ROOT"
# Oracle Linux(SELinux)에서는 nginx가 읽을 수 있도록 보안 문맥을 맞춘다
if command -v restorecon >/dev/null 2>&1; then sudo restorecon -R "$WEB_ROOT" || true; fi

# 함께 쓰기 서버: 실행 파일을 고정 경로에 두고, 서비스가 등록돼 있으면 다시 시작한다 (기록은 /var/lib/interior-pm 에 그대로 남는다)
sudo install -D -m 644 "$SRC/deploy/server.js" /opt/interior-pm/server.js
# 실사 렌더 작업자(선택): Docker가 있으면 Blender 이미지를 만들고 작업자를 켠다. 실패해도 앱 배포는 계속한다.
sudo install -D -m 644 "$SRC/deploy/render/worker.js" /opt/interior-pm/render/worker.js
sudo install -D -m 644 "$SRC/deploy/render/scene.py" /opt/interior-pm/render/scene.py
if command -v docker >/dev/null 2>&1 && [[ "${RENDER:-1}" == "1" ]]; then
  if ! docker image inspect interior-blender:latest >/dev/null 2>&1 || [[ "$SRC/deploy/render/Dockerfile" -nt /opt/interior-pm/render/.image ]]; then
    docker build -q -t interior-blender:latest "$SRC/deploy/render" && sudo touch /opt/interior-pm/render/.image || echo '렌더 이미지 만들기 실패(앱은 그대로 동작)'
  fi
  sudo install -m 644 "$SRC/deploy/interior-render.service" /etc/systemd/system/interior-render.service
  sudo systemctl daemon-reload; sudo systemctl enable --now interior-render >/dev/null 2>&1; sudo systemctl restart interior-render; echo '렌더 작업자 재시작'
fi
# (grep -q로 파이프를 일찍 닫으면 pipefail 때문에 조건이 거짓이 되므로 systemctl cat으로 확인한다)
if systemctl cat interior-pm.service >/dev/null 2>&1; then sudo systemctl restart interior-pm; echo '동기화 서버 재시작'; fi

sudo nginx -t
sudo systemctl reload nginx
echo "배포 완료: $WEB_ROOT ($(git -C "$SRC" log -1 --format='%h %s'))"
