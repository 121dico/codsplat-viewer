# CoDSplat

[打开交互展示](https://121dico.github.io/codsplat-viewer/) · [七模型对比](https://121dico.github.io/codsplat-viewer/viewer.html) · [English](https://121dico.github.io/codsplat-viewer/?lang=en) · [Comparison player](https://121dico.github.io/codsplat-viewer/viewer-en.html)

[![Bluewater Reef rendered with CoDSplat](images/bluewater.jpg)](https://121dico.github.io/codsplat-viewer/)

## 移动中的新视角

在八个水下场景中观察相机移动和转向时的重建结果。首页可以拖动分界线对照 CoDSplat 同一帧的有水与无水渲染，播放时相机轨迹同步更新。详细播放器支持七模型同屏、并排放大、逐帧查看和三维相机轨迹。选择“复制此帧链接”可分享具体位置。

- 前四个场景来自 SeaThru-NeRF，后四个来自 IHUS。每个场景有两个镜头。
- 每条轨迹有 121 帧。首尾对应实拍机位，中间 119 帧是相机移动并转向时的新视角。局部回放复用第 20–100 帧。
- 左上角为有水实拍。中间帧和局部回放只提供邻近机位的照片，可能有视差和跳切。无水画面没有实拍真值，3DGS 只作 RGB 参照。
- 从 616 条候选轨迹中选取 16 条，展示 CoDSplat 相对稳定且其他方法出现可见差异的案例。画面用于定性观察，不能由此推断全场景排名。
- CoDSplat 使用包含 DCR、AWP 和 WFS 的 20,000 步模型原生渲染。页面展示的结果没有混入双参考图。

## WaterSplatting 与 CoDSplat 的转向对比

[逐帧查看](https://121dico.github.io/codsplat-viewer/turns.html) · [40 秒合集](https://121dico.github.io/codsplat-viewer/media/turns/turns.mp4) · [English player](https://121dico.github.io/codsplat-viewer/turns.html?lang=en)

从 616 条候选轨迹中，每个场景选取一条能看出 WaterSplatting 拉丝或遮挡的轨迹。其中四条也在主播放器中，另四条是新镜头。每条轨迹都提供有水和无水两种渲染。两侧共用相机位姿、帧号和固定裁剪区域。点击“七模型”查看完整画面和放大位置。以下链接直接定位到观察帧。

| 场景 · Scene | 观察区域 · Region | 版本 · Medium | 帧 · Frame |
| --- | --- | --- | ---: |
| [Curasao](https://121dico.github.io/codsplat-viewer/turns.html#scene=cur&mode=dry&f=60) | 上方礁脊 · Upper reef ridge | 无水 · Without water | 61 / 121 |
| [IUI3-RedSea](https://121dico.github.io/codsplat-viewer/turns.html#scene=iui&mode=dry&f=60) | 右侧水域 · Right edge | 无水 · Without water | 61 / 121 |
| [Japanese Gardens](https://121dico.github.io/codsplat-viewer/turns.html#scene=jp&mode=dry&f=45) | 远处礁尖 · Distant reef tip | 无水 · Without water | 46 / 121 |
| [Panama](https://121dico.github.io/codsplat-viewer/turns.html#scene=pan&mode=dry&f=60) | 左上方礁群 · Upper left reef | 无水 · Without water | 61 / 121 |
| [Clam Garden](https://121dico.github.io/codsplat-viewer/turns.html#scene=1&mode=wet&f=60) | 右侧珊瑚边缘 · Right coral edge | 有水 · With water | 61 / 121 |
| [Bluewater Reef](https://121dico.github.io/codsplat-viewer/turns.html#scene=2&mode=dry&f=30) | 鱼群与礁坡 · Fish and reef slope | 无水 · Without water | 31 / 121 |
| [Coral Patch](https://121dico.github.io/codsplat-viewer/turns.html#scene=3&mode=wet&f=60) | 右下方沙地 · Sand at lower right | 有水 · With water | 61 / 121 |
| [Shallow Lagoon](https://121dico.github.io/codsplat-viewer/turns.html#scene=4&mode=dry&f=45) | 近水面区域 · Near the surface | 无水 · Without water | 46 / 121 |

The turn viewer features one path per scene, each rendered with and without water. Four paths are new to this viewer. The clips were chosen to illustrate visible streaks or occlusions in WaterSplatting. Both methods use the same camera pose, frame and fixed crop. Use the seven-method view to check the full image. These examples cannot establish artifact frequency or an overall ranking.

## Underwater novel views

Use the slider to inspect the same CoDSplat frame with and without the water medium. Follow the camera path or open the comparison player to inspect a reference alongside CoDSplat. The player follows the scene and method order of the paper.

**Scenes** — Curasao, IUI3-RedSea, Japanese Gardens, Panama, Clam Garden, Bluewater Reef, Coral Patch and Shallow Lagoon.

**Methods** — 3DGS, SeaThru-NeRF, 3D-UIR, SeaSplat, WaterSplatting, UW-GS and CoDSplat. The top-left tile is an underwater photograph. Only the endpoints of a full shot have a matching camera pose. Intermediate frames and all crops show a nearby photograph. There is no photographic ground truth for the water-removed output. 3DGS serves as an RGB reference in that view.

**Selection** — The 16 paths were selected from 616 candidates to illustrate cases where CoDSplat remained relatively stable and other methods showed visible differences. The examples cannot establish a ranking across all views. CoDSplat uses native renders from the 20,000-step model with DCR, AWP and WFS, without dual-reference blending.

## Local preview

Serve this directory with a static HTTP server, for example `python3 -m http.server 8080 --bind 127.0.0.1`, and open [localhost](http://127.0.0.1:8080/). A server with HTTP range support is recommended for seeking.

This repository contains the static viewer and compressed demonstration media. Manrope is distributed under the [SIL Open Font License](assets/manrope-OFL.txt).
