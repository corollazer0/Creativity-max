# 실사 렌더용 Blender(Cycles) — Alpine 패키지의 aarch64·x86_64 빌드. 네트워크 없이, 일반 사용자 권한으로만 실행한다.
FROM alpine:3.23
RUN apk add --no-cache blender-headless py3-numpy && blender-headless --version | head -1
