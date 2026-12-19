# CoDSplat

[打开交互展示](https://121dico.github.io/codsplat-viewer/) · [七模型对比](https://121dico.github.io/codsplat-viewer/viewer.html) · [English](https://121dico.github.io/codsplat-viewer/?lang=en) · [Comparison player](https://121dico.github.io/codsplat-viewer/viewer-en.html)

[![Bluewater Reef rendered with CoDSplat](images/bluewater.jpg)](https://121dico.github.io/codsplat-viewer/)

## 移动中的新视角

在八个水下场景中观察相机移动和转向时的重建结果。首页可以拖动分界线对照 CoDSplat 同一帧的有水与无水渲染，播放时相机轨迹同步更新。详细播放器支持七模型同屏、并排放大、逐帧查看和三维相机轨迹。选择“复制此帧链接”可分享具体位置。

- 前四个场景来自 SeaThru-NeRF，后四个来自 IHUS。每个场景有两个镜头。[54 秒总览](https://121dico.github.io/codsplat-viewer/media/overview.mp4?v=grid-2) 依次播放各场景第一镜的有水、无水局部回放。
- 每条轨迹有 121 帧。首尾对应实拍机位，中间 119 帧是相机移动并转向时的新视角。局部回放复用第 20–100 帧。
- 左上角为有水实拍。中间帧和局部回放只提供邻近机位的照片，可能有视差和跳切。无水画面没有实拍真值，3DGS 只作 RGB 参照。
- 从 616 条候选轨迹中选取 16 条，展示 CoDSplat 相对稳定且其他方法出现可见差异的案例。第一镜的筛选关注了 WaterSplatting 在转向时出现的可见伪影。七种方法按相同的机位、时间和裁切范围展示。所选片段用于定性观察，不能由此推断全场景排名。
- CoDSplat 使用包含 DCR、AWP 和 WFS 的 20,000 步模型原生渲染。页面展示的结果没有混入双参考图。

## Underwater novel views

Use the slider to inspect the same CoDSplat frame with and without the water medium. Follow the camera path or open the comparison player to inspect a reference alongside CoDSplat. The player follows the scene and method order of the paper. The [54-second overview](https://121dico.github.io/codsplat-viewer/media/overview.mp4?v=grid-2) replays the first shot of each scene with and without water, using the same crop.

**Scenes** — Curasao, IUI3-RedSea, Japanese Gardens, Panama, Clam Garden, Bluewater Reef, Coral Patch and Shallow Lagoon.

**Methods** — 3DGS, SeaThru-NeRF, 3D-UIR, SeaSplat, WaterSplatting, UW-GS and CoDSplat. The top-left tile is an underwater photograph. Only the endpoints of a full shot have a matching camera pose. Intermediate frames and all crops show a nearby photograph. There is no photographic ground truth for the water-removed output. 3DGS serves as an RGB reference in that view.

**Selection** — The 16 paths were selected from 616 candidates to illustrate cases where CoDSplat remained relatively stable and other methods showed visible differences. Selection of the first shot in each scene focused on visible artifacts in WaterSplatting during turns. All seven methods share the same poses, timing and crops. These examples cannot establish a ranking across all views. CoDSplat uses native renders from the 20,000-step model with DCR, AWP and WFS, without dual-reference blending.

## Local preview

Serve this directory with a static HTTP server, for example `python3 -m http.server 8080 --bind 127.0.0.1`, and open [localhost](http://127.0.0.1:8080/). A server with HTTP range support is recommended for seeking.

This repository contains the static viewer and compressed demonstration media. Manrope is distributed under the [SIL Open Font License](assets/manrope-OFL.txt).
