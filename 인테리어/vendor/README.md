# vendor

`three-bundle.js` — 3D 배치 화면(js/sim3d.js)이 쓰는 three.js 묶음. 빌드 도구 없이 동작하도록 한 파일로 미리 묶어 둔다.
CSP(`script-src 'self'`) 때문에 CDN·import map 대신 이 서버에서 직접 내려준다. 라이선스는 `LICENSES.txt`.

| 패키지 | 버전 | 용도 |
|---|---|---|
| three | 0.187.0 | 실시간 3D (PBR 재질, 그림자, Khronos PBR Neutral 톤매핑) |
| three-gpu-pathtracer | 0.0.28 | 「사진처럼 렌더」 — 브라우저 GPU로 빛 경로 추적 |
| three-mesh-bvh | 0.10.0 | 경로 추적용 가속 구조 (three-gpu-pathtracer 의존) |

다시 만들기:

```bash
mkdir /tmp/vb && cd /tmp/vb && npm init -y && npm i three@0.187.0 three-gpu-pathtracer@0.0.28 three-mesh-bvh@0.10.0 esbuild
cat > entry.js <<'JS'
export * from 'three';
export { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
export { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
export { WebGLPathTracer, GradientEquirectTexture } from 'three-gpu-pathtracer';
export { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
JS
npx esbuild entry.js --bundle --format=esm --minify --target=es2020 --legal-comments=eof --outfile=three-bundle.js
```
