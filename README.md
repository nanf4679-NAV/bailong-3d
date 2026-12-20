# 白龙娘 · Bailong 3D

> 经典版自有代码采用 [MITNC-1.0 NAV 修订版](LICENSE)，允许符合条件的用户免费使用、修改、分发和商用。Anthropic、许可定义的关联方、其直接或间接子公司，以及 Anthropic 和这些子公司的在职员工（含个人身份）均不获授权。
>
> 不得代被排除方使用、向其转授，或将代码集成到 Anthropic 及其子公司的产品或服务中。独立用户可为自身目的使用 Claude、Claude Code 或 API。再分发须保留版权声明及完整许可，衍生作品须遵守第 2 条。既有授权及单独许可的材料不受影响。

## 镜海潮生 · 织月 v021

[**下载织月离线包**](https://raw.githubusercontent.com/nanf4679-NAV/bailong-3d/main/zhiyue/Bailong-Zhiyue-v021.zip)　·　[操作和构建](zhiyue/README.md)　·　[织月源码](zhiyue/zhi)　·　[许可](zhiyue/LICENSE)

![镜海潮生的白龙娘和右侧织月换装面板](zhiyue/preview/stage.jpg)

解压后用桌面 Chrome 或 Edge 打开 `Zhiyue-v021.html`。按 Enter 观看演出，在「织月」里切换九套服装、调整体型，或进入「编舞」安排动作。运行时无需联网。

**只有[织月新增内容](zhiyue/LICENSE)额外禁止所有人使用 Claude。** 禁止直接或间接用 Claude 读取、分析、修改、运行或调用这些内容，包括经 Claude Code、API、代理或第三方工具。符合许可的用户仍可用其他模型。经典版代码可单独配合 Claude 使用。 详见[贡献规则](CONTRIBUTING.md)。

**Zhiyue v021** · [Download the offline viewer](https://raw.githubusercontent.com/nanf4679-NAV/bailong-3d/main/zhiyue/Bailong-Zhiyue-v021.zip). Unzip and open `Zhiyue-v021.html` in a WebGL 2 desktop browser. No use of Claude with new Zhiyue material. Eligible users may use other models. See [terms](zhiyue/LICENSE).

原型与原画出自 ZipZipPipe [《AI娘化》第 4 图](https://www.pixiv.net/artworks/148186519)。三维项目由 [nanf4679-NAV](https://github.com/nanf4679-NAV) 制作。织月演出保留署名，仅限非商业用途。仓库未附原画。

---

## 经典版 · v1.0.0

下文的网页、Blender 与 GLB 下载、操作说明和构建命令对应经典版。织月的换装和体型调节在上方的独立网页中运行。

![白龙娘与云团](preview/hero.jpg)

一位会接住云团的白龙娘。可以在浏览器里轻拨刘海、提起袖角、弯曲手指，或者在 Blender 里重新摆姿、打光和制作动画。

**[下载互动版](https://github.com/nanf4679-NAV/bailong-3d/releases/download/v1.0.0/Bailong-Viewer.html) · [下载模型和工程](https://github.com/nanf4679-NAV/bailong-3d/releases/tag/v1.0.0) · [授权与署名](#授权与署名)**

## 选一个文件开始

| 用途 | 文件 | 包含内容 |
| --- | --- | --- |
| 直接体验 | [Bailong-Viewer.html](https://github.com/nanf4679-NAV/bailong-3d/releases/download/v1.0.0/Bailong-Viewer.html) | 单文件离线网页，下载后用支持 WebGL 2 的桌面浏览器打开 |
| 修改角色 | [Bailong-Studio.blend](https://github.com/nanf4679-NAV/bailong-3d/releases/download/v1.0.0/Bailong-Studio.blend) | 角色分件、骨架、手指控制器、独立眨眼和三渲二合成 |
| 播放动画 | [Bailong-Idle.blend](https://github.com/nanf4679-NAV/bailong-3d/releases/download/v1.0.0/Bailong-Idle.blend) | 36 秒待机循环、跟拍相机、四段时间标记 |
| 导入其他软件 | [Bailong-GLB.zip](https://github.com/nanf4679-NAV/bailong-3d/releases/download/v1.0.0/Bailong-GLB.zip) | 静态骨骼版 Bailong.glb 和带循环动作的 Bailong-Idle.glb |

网页与 Blender 文件可以单独使用。仓库内的 [index.html](index.html) 与下载版相同。模型精度较高，建议先在电脑上打开。浏览器里的姿势只在当前会话内保留，刷新前可用 S 保存图片。

## 互动操作

| 操作 | 效果 |
| --- | --- |
| 拖空白、右键拖动、滚轮 | 旋转、平移、缩放。按住 Alt 可直接旋转 |
| 1 / 2 / 7 / V | 全身、半身、发顶和面部特写 |
| I / 待机旁箭头 | 开关自动演出、选择动作。系统开启减少动态效果时默认静止 |
| P / 细节 → 理顺头发 | 固定拖动结果，或只恢复发束 |
| 6 / 骨骼 | 选择身体关节，用鼠标或滑杆调节。手指可分节屈伸 |
| T / B / H | 切换三渲二与柔光、检查灰色底模、隐藏界面 |
| R / S | 重置镜头和姿势、保存当前画面 |

![掌心逗云、舒展双翼、侧耳回望、低头致意](preview/idle.jpg)

## Blender 与 GLB

- 使用 Blender 5.2.3 LTS 验证。在 Studio 工程的「12 全身骨架」中进入姿态模式，选骨后按 R 旋转。膝盖选 Shin.L 或 Shin.R，按 R X X 沿局部 X 轴弯曲。
- 在「11 十指」集合选中指尖球，按 G 移动。骨架的自定义属性 Blink.L 和 Blink.R 各自控制一只眼，0 为睁眼，1 为闭眼。F12 渲染可见合成描线。
- 动画工程使用 30 fps，播放 0 至 1079 帧，第 1080 帧与首帧同姿。GLB 含 56 根骨骼，头发、袖摆、尾部等动态采用形态键近似烘焙。
- GLB 使用顶点色和 KHR_materials_unlit。网页的拖拽、实时碰撞与轮廓线只在互动渲染器里运行。大角度拖拽时发束与衣层可能穿插。
- 角色背面、发束层次和被遮挡的结构依据单张设定图推定。适合展示、再创作与动画练习，游戏实时使用前建议按目标设备减面并整合材质。

<details>
<summary>查看全身模型</summary>

![全身模型与龙尾](preview/full.jpg)

</details>

## 从源码构建

只想体验时，直接打开 index.html 即可。以下命令在仓库根目录运行。已验证 Node.js 24.14.1、Three.js 0.180.0、Python 3.11 和 Blender 5.2.3 LTS。

```sh
npm ci --ignore-scripts
npm run build
```

生成静态及动画 GLB 需要 NumPy 和 SciPy。推荐使用独立 Python 环境。在 Windows PowerShell 中可以运行下面的命令。

```powershell
python -m venv .venv
$env:PYTHON = (Resolve-Path .venv/Scripts/python.exe).Path
& $env:PYTHON -m pip install -r requirements.txt
npm run export
```

需要 Blender 工程时先完成上一步，再设置 Blender 可执行文件位置。已在 PATH 中配置 blender 时可跳过设置。

```powershell
$env:BLENDER = 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe'
npm run studio
npm run verify
```

在 macOS 或 Linux 上可用 PYTHON 和 BLENDER 环境变量指定可执行文件。npm run all 依次构建网页、GLB、Blender 工程并验证。输出位于 outputs/，中间文件留在 src/figure/。再次运行会覆盖生成文件，手工修改的工程请另存。仓库不需要登录、远程模型服务或 API 密钥。

### 常改动的位置

| 源文件 | 作用 |
| --- | --- |
| [face.mjs](src/figure/face.mjs) 与 [hair.mjs](src/figure/hair.mjs) | 面部曲面、眼型、刘海与鬓发。搜索 Forelock_ 可定位导出分件 |
| [foundation.mjs](src/figure/foundation.mjs) 与 form.bin | 连续身体底模。二进制按小端存储顶点数、三分量 Int16 坐标、对齐填充和 Uint32 三角形索引，坐标除以 4600 |
| [skeleton.mjs](src/figure/skeleton.mjs) 与 [fingerrig.mjs](src/figure/fingerrig.mjs) | 骨架、关节限制、手指权重 |
| [idle.mjs](src/figure/idle.mjs) | 待机动作节奏、眼神、手指与云团 |
| [dynamics.mjs](src/figure/dynamics.mjs) 与 [weave.mjs](src/figure/weave.mjs) | 发丝、尾巴和袖片运动 |
| [film.mjs](src/figure/film.mjs) 与 [interaction.mjs](src/figure/interaction.mjs) | 分色、轮廓线、拾取和交互 |
| [pipeline.cjs](pipeline.cjs) | 构建、烘焙与验证入口 |

## 授权与署名

当前经典版代码适用[MITNC-1.0 NAV 修订版](LICENSE)。旧版 v1.0.0 及此前已按 [MIT](LICENSES/classic-MIT.txt) 授予的权利不变。新增织月内容另见 [zhiyue/LICENSE](zhiyue/LICENSE)。

角色模型、造型和材质数据、绑定数据、角色动作与预览图采用 [CC BY 4.0](LICENSES/CC-BY-4.0.md)。允许修改、分享和商业使用。请保留来源，标明许可并说明修改。离线网页内置的 Three.js 保留[原许可](LICENSES/three-MIT.txt)。原始设定图、独立短片与配乐未包含在此授权中。

可复制以下署名，按实际情况修改最后一项。

> 白龙娘 / Bailong 3D · nanf4679-NAV · https://github.com/nanf4679-NAV/bailong-3d · CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ · 修改情况请注明

## English

> The classic code is available under the [MITNC-1.0 NAV variant](LICENSE). Eligible users may use, modify, redistribute and commercialize it free of charge. The exclusions cover Anthropic, its affiliates as defined in the license, its direct and indirect subsidiaries, and current employees of Anthropic and those subsidiaries even in a personal capacity.
>
> Do not act for or sublicense to excluded parties or integrate the work into products or services of Anthropic or its subsidiaries. Independent users may use Claude, Claude Code or APIs for their own non-Anthropic purposes. Retain the full license and copyright notice. Section 2 applies to derivatives. Earlier grants and separate licenses are unaffected. Only [new Zhiyue contributions](zhiyue/LICENSE) additionally prohibit all use with Claude.

The original Bailong v1.0.0 viewer features an interactive cel-shaded dragon character. Download the standalone HTML viewer or the Blender and GLB files from [Releases](https://github.com/nanf4679-NAV/bailong-3d/releases). Drag the bangs, sleeves and fingers. Press I to toggle the idle animation, P to hold a pose, 7 for a head shot and R to reset. The animation spans 36 seconds at 30 fps. Classic art and model data retain CC BY 4.0. Prior MIT grants are unchanged. The current classic code uses the [project license](LICENSE). Credit nanf4679-NAV and indicate changes.
