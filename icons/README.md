# 앱 아이콘

- `icon.svg` / `icon-maskable.svg`: 원본 벡터.
- `icon-192.png`, `icon-512.png`: 일반 아이콘.
- `icon-maskable-512.png`: 마스커블(안전 영역 안에 내용 배치).

macOS에서 다음처럼 생성했다.

```bash
qlmanage -t -s 512 -o render icon.svg
qlmanage -t -s 512 -o render icon-maskable.svg
mv render/icon.svg.png icon-512.png
mv render/icon-maskable.svg.png icon-maskable-512.png
sips -z 192 192 icon-512.png --out icon-192.png
```

다른 환경에서는 SVG를 512px PNG로 변환한 뒤 192px로 줄이면 된다.
아이콘을 바꾸면 `manifest.webmanifest`의 크기 표기와 `service-worker.js`의 캐시 목록을 함께 확인한다.
