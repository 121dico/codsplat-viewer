# CoDSplat

[打开交互展示](https://121dico.github.io/codsplat-viewer/) · [七模型对比](https://121dico.github.io/codsplat-viewer/viewer.html) · [English](https://121dico.github.io/codsplat-viewer/?lang=en) · [Comparison player](https://121dico.github.io/codsplat-viewer/viewer-en.html)

[![Bluewater Reef rendered with CoDSplat](images/bluewater.jpg)](https://121dico.github.io/codsplat-viewer/)

## 移动中的新视角

在八个水下场景中观察相机移动和转向时的重建结果。首页可以拖动分界线对照 CoDSplat 同一帧的有水与无水渲染，播放时相机轨迹同步更新。详细播放器支持七模型同屏、并排放大、逐帧查看和三维相机轨迹。选择“复制此帧链接”可分享具体位置。

- 前四个场景来自 SeaThru-NeRF，后四个来自 IHUS。每个场景有两个镜头。[54 秒总览](https://121dico.github.io/codsplat-viewer/media/overview.mp4?v=original-942d74e) 按场景依次播放有水和无水局部回放。Curasao 和 Shallow Lagoon 使用第二镜，其余场景使用第一镜。
- 每条轨迹有 121 帧。首尾对应实拍机位，中间 119 帧是相机移动并转向时的新视角。局部回放复用第 20–100 帧。
- 左上角为有水实拍。中间帧和局部回放只提供邻近机位的照片，可能有视差和跳切。无水画面没有实拍真值，3DGS 只作 RGB 参照。
- 从 616 条候选轨迹中选取 16 条，展示 CoDSplat 相对稳定且其他方法出现可见差异的案例。画面用于定性观察，不能由此推断全场景排名。
- CoDSplat 使用包含 DCR、AWP 和 WFS 的 20,000 步模型原生渲染。页面展示的结果没有混入双参考图。

[有水局部连播 · 27 秒](https://121dico.github.io/codsplat-viewer/viewer.html#scene=cur&mode=wet&f=323&play=tour) · [有水 MP4 · 7.0 MB](https://121dico.github.io/codsplat-viewer/media/underwater.mp4?v=original-942d74e)

点击场景名可循环播放总览中对应的有水片段，七个模型保持同屏。

[Curasao](https://121dico.github.io/codsplat-viewer/viewer.html#scene=cur&mode=wet&f=323&play=loop) · [IUI3-RedSea](https://121dico.github.io/codsplat-viewer/viewer.html#scene=iui&mode=wet&f=121&play=loop) · [Japanese Gardens](https://121dico.github.io/codsplat-viewer/viewer.html#scene=jp&mode=wet&f=121&play=loop) · [Panama](https://121dico.github.io/codsplat-viewer/viewer.html#scene=pan&mode=wet&f=121&play=loop) · [Clam Garden](https://121dico.github.io/codsplat-viewer/viewer.html#scene=1&mode=wet&f=121&play=loop) · [Bluewater Reef](https://121dico.github.io/codsplat-viewer/viewer.html#scene=2&mode=wet&f=121&play=loop) · [Coral Patch](https://121dico.github.io/codsplat-viewer/viewer.html#scene=3&mode=wet&f=121&play=loop) · [Shallow Lagoon](https://121dico.github.io/codsplat-viewer/viewer.html#scene=4&mode=wet&f=323&play=loop)

## Underwater novel views

Use the slider to inspect the same CoDSplat frame with and without the water medium. Follow the camera path or open the comparison player to inspect a reference alongside CoDSplat. The player follows the scene and method order of the paper. The [54-second overview](https://121dico.github.io/codsplat-viewer/media/overview.mp4?v=original-942d74e) replays each scene with and without water. It uses shot 02 for Curasao and Shallow Lagoon and shot 01 for the other six scenes.

[Underwater tour · 27 seconds](https://121dico.github.io/codsplat-viewer/viewer-en.html#scene=cur&mode=wet&f=323&play=tour) · [Underwater MP4 · 7.0 MB](https://121dico.github.io/codsplat-viewer/media/underwater.mp4?v=original-942d74e)

Pick a scene to loop its underwater segment from the overview with all seven methods in view.

[Curasao](https://121dico.github.io/codsplat-viewer/viewer-en.html#scene=cur&mode=wet&f=323&play=loop) · [IUI3-RedSea](https://121dico.github.io/codsplat-viewer/viewer-en.html#scene=iui&mode=wet&f=121&play=loop) · [Japanese Gardens](https://121dico.github.io/codsplat-viewer/viewer-en.html#scene=jp&mode=wet&f=121&play=loop) · [Panama](https://121dico.github.io/codsplat-viewer/viewer-en.html#scene=pan&mode=wet&f=121&play=loop) · [Clam Garden](https://121dico.github.io/codsplat-viewer/viewer-en.html#scene=1&mode=wet&f=121&play=loop) · [Bluewater Reef](https://121dico.github.io/codsplat-viewer/viewer-en.html#scene=2&mode=wet&f=121&play=loop) · [Coral Patch](https://121dico.github.io/codsplat-viewer/viewer-en.html#scene=3&mode=wet&f=121&play=loop) · [Shallow Lagoon](https://121dico.github.io/codsplat-viewer/viewer-en.html#scene=4&mode=wet&f=323&play=loop)

**Methods** — 3DGS, SeaThru-NeRF, 3D-UIR, SeaSplat, WaterSplatting, UW-GS and CoDSplat. The top-left tile is an underwater photograph. Only the endpoints of a full shot have a matching camera pose. Intermediate frames and all crops show a nearby photograph. There is no photographic ground truth for the water-removed output. 3DGS serves as an RGB reference in that view.

**Selection** — The 16 paths were selected from 616 candidates to illustrate cases where CoDSplat remained relatively stable and other methods showed visible differences. The examples cannot establish a ranking across all views. CoDSplat uses native renders from the 20,000-step model with DCR, AWP and WFS, without dual-reference blending.

## Local preview

Serve this directory with a static HTTP server, for example `python3 -m http.server 8080 --bind 127.0.0.1`, and open [localhost](http://127.0.0.1:8080/). A server with HTTP range support is recommended for seeking.

This repository contains the static viewer and compressed demonstration media. Manrope is distributed under the [SIL Open Font License](assets/manrope-OFL.txt).
