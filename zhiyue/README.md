# 镜海潮生 · 织月 v021

[**下载离线包**](https://raw.githubusercontent.com/nanf4679-NAV/bailong-3d/main/zhiyue/Bailong-Zhiyue-v021.zip)　·　[校验值](SHA256SUMS.txt)　·　[许可](LICENSE)　·　[贡献规则](../CONTRIBUTING.md)

解压后用支持 WebGL 2 的桌面 Chrome 或 Edge 打开 `Zhiyue-v021.html`。音乐、舞台、模型与动作都在网页里。首次运行需要编译着色器，建议开启硬件加速。

![织月 v021 运行画面](preview/stage.jpg)

> 织月新增内容采用 [MITNC-1.0 NAV-Zhiyue 修订版](LICENSE)。Anthropic、其子公司及其在职员工（含个人身份）不获授权。不得将织月新增内容集成到这些公司的产品或服务中，也不得使用 Claude 处理织月新增内容。详见[许可](LICENSE)。

## 上手

| 想做的事 | 操作 |
| --- | --- |
| 看演出 | Enter 开始，F 全屏，H 隐藏界面，R 回到待机 |
| 换装和试身 | 进入「织月」，在服装下方拖动「胸部大小」。默认 50%，右侧圆箭头可复位 |
| 对照侧面 | 选择「查看底模」和「侧看」，观察后点「恢复造型」 |
| 调整细节 | 拖动发束、裙边、水袖或挂件。右键转动镜头，滚轮缩放 |
| 保存搭配 | 「织月」→「风向与物理」→「保存方案」。换设备或换文件后可读回方案 |
| 编舞 | 在「一句话编舞」输入“向右走两步，挥手，转一圈，比心，最后鞠躬”。动作在本机匹配 |
| 导出 | 可保存动作和镜头 VMD。浏览器实时效果不会自动写进经典版的 Blender 或 GLB 文件 |

![同一待机姿势的九套服装](preview/wardrobe.jpg)

<details>
<summary>查看抬手和侧面贴合测试</summary>

![西装与夹克在三档体型下的动作](preview/motion.jpg)

服装根据身体轮廓、骨骼和分层碰撞调整。极端姿势、外部动作或强拖拽仍可能有局部穿插。
</details>

## 从源码构建

下载整个仓库或克隆仓库后，在仓库根目录使用 Node.js 22 及以上版本运行以下命令。已包含构建输入，无需下载模型或安装 npm 依赖。

```sh
node zhiyue/zhi/build.cjs --release
```

产物是 `zhiyue/app/Stage21.html`。正常构建时请保持环境变量 `CH_PROJECT` 未设置。入口读取根目录的经典版 `index.html` 和 `src/figure/interaction.mjs`，只下载 `zhiyue` 子目录会缺少这两项。生成离线包可在根目录运行 `python zhiyue/package.py`。

| 位置 | 内容 |
| --- | --- |
| [zhi/weave](zhi/weave) | 底模、面部、头发、服装、物理与着色器 |
| [zhi/weave/shape21.js](zhi/weave/shape21.js) | 体型调节、衣片位移和法线更新 |
| [zhi/player](zhi/player) | 舞台控制、拍照、录制、调姿和织月界面 |
| [zhi/stage](zhi/stage) 与 [zhi/dance](zhi/dance) | 程序化舞台与整曲动作 |
| [zhi/pmx](zhi/pmx) | 动作和镜头转换 |
| [zhi/lab](zhi/lab) | 可选校验脚本，需 Playwright 与 Chromium，可用 CHROME_PATH 指向浏览器 |

在完成构建并准备好测试依赖后，可从仓库根目录运行以下命令。结果写入 `zhiyue/qa`，不会进入分发包。

```sh
node zhiyue/zhi/lab/test21.cjs
node zhiyue/zhi/lab/view21.cjs
node zhiyue/zhi/lab/plate21.cjs fit
```

## 署名与修改

**只有[织月新增内容](LICENSE)额外禁止所有人使用 Claude。** 禁止直接或间接用 Claude 读取、分析、修改、运行或调用这些内容，包括经 Claude Code、API、代理或第三方工具。符合许可的用户仍可用其他模型。经典版代码可单独配合 Claude 使用。 详见[贡献规则](../CONTRIBUTING.md)。

- 原型与原画出自 ZipZipPipe [《AI娘化》第 4 图](https://www.pixiv.net/artworks/148186519)，仓库不包含原画。
- 三维项目由 [nanf4679-NAV](https://github.com/nanf4679-NAV/bailong-3d) 制作。配乐《镜海潮生》随非商业演出使用，音乐未按模型许可单独发布。
- 当前经典版代码适用[项目许可](../LICENSE)，此前的 [MIT 授权](../LICENSES/classic-MIT.txt)不变。经典版模型素材与第三方库分别保留 [CC BY 4.0](../LICENSES/CC-BY-4.0.md) 和 [Three.js 原许可](../LICENSES/three-MIT.txt)。
- 渲染与织物表现参考 csdjk 的 [LcL-SilkAndShade](https://github.com/csdjk/LcL-SilkAndShade)。本项目使用自身的 WebGL 实现，未包含该演示的角色、贴图或 Unity 工程。
