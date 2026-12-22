# project-drive

## 《候场》离线工程 M0

[试走与制作说明](HouChang_M0/README.md) · [任务与验收](HouChang_M0/TASKS.md) · [K1 资料索引](HouChang_M0/HC_K1/README.md) · [Codex 工作约定](AGENTS.md)

下载或克隆仓库后，用浏览器打开 `HouChang_M0/index.html`。在工作台选「进入大厅」→「进入值班室」，保持朝向连按两次 F，先摸到水泥，再听见三下。也可以进入整数格制图室，改房间名后点「试玩」。

工程包含两张相连的地图、战斗试段、神仆存读档、制图室、技能试配台和 16 个独立试验。主试段仍是单人、单层、静止试靶。完整追逐、多人队列和全结局尚未集成。

### 云端 Codex 从这里开始

从仓库根目录执行。基础检查使用 Node.js 20 或更高版本、Python 3.10 或更高版本和 Make，不需要安装项目依赖，也不需要联网。

```sh
make test
python3 -B HouChang_M0/HC_K1/lookup.py --spec 规范05
python3 -B HouChang_M0/HC_K1/lookup.py H018
```

没有 Make 时，依次执行 `node HouChang_M0/tests/check.cjs`、`python3 -B HouChang_M0/HC_K1/check.py` 和 `python3 -B scripts/check_pages.py`。

| 要做的事 | 从仓库根目录运行 |
| --- | --- |
| 检查游戏逻辑、资料、地图、离线链接和脚本语法 | `make test` |
| 对照本次导入的文件校验清单 | `make verify`，仅用于未修改的工程 |
| 本机预览工作台 | `make serve`，打开 [本机入口](http://127.0.0.1:8765/)，可用 `PORT=8766` 改端口 |
| 浏览器实测，含触屏、存读档、编辑器与离线入口 | `make browser`，另需 Python Playwright 和 Chromium，可用 `HC_CHROMIUM` 指定浏览器路径 |
| 导出完整工程和独立资料包 | `make package`，生成 `dist/HouChang_M0.zip` 和 `dist/HC_K1.zip` |

### 按任务找文件

| 内容 | 入口 |
| --- | --- |
| 章节裁决与设定归属 | [增量 08 裁决表](HouChang_M0/HC_K1/notes/设定增量08-全游戏规范.md) · [16 章正文](HouChang_M0/HC_K1/spec/) · [角色与技能数据](HouChang_M0/HC_K1/core/) |
| 走图、探查、声路、接战和存档 | [运行内核](HouChang_M0/game/CORE.md) · [源码](HouChang_M0/game/) · [测试](HouChang_M0/tests/) |
| 地图制作与试走 | [制图室](HouChang_M0/tools/EDITOR.md) · [格式](HouChang_M0/FORMAT.md) · [地铁样图](HouChang_M0/maps/metro.json) |
| 技能试配与属性 | [试配说明](HouChang_M0/tools/SKILLS.md) · [C01 面板](HouChang_M0/HC_K1/tools/C01/) |
| 声画、动作、演出等单项试验 | [试验页](HouChang_M0/trials/) · [素材来源表](HouChang_M0/assets/source.tsv) |

### 资料与发行包

M0 和独立 K1 的 95 个资料文件在导入前逐字节一致。仓库只维护 [HouChang_M0/HC_K1](HouChang_M0/HC_K1/) 这一份。第 09 章部分已定，第 16 章仍为讨论稿。原件 H084、H085、H086 的费用和地铁猎场波次差额继续保留为待定项。任务书中的 M1-A 至 M1-E 为后续建议。

试验页在仓库内共享本地 PNG，单页复制时请带上素材，或运行 `make package` 取用重新内嵌图片的试验页。第 07 份作品目录已移除个人文件库地址，包外作品保留标题。独立 K1 仅链接自身附带的工具与资料。

打包脚本读取 Git 已跟踪文件的工作区内容，新增文件需先加入 Git。直接解压源码且没有 Git 元数据时，脚本按发行清单选取文件。导出时重新计算工程包内校验值，不改写仓库里的导入清单。

提交前，请确认文件适合公开分享，且不含密码、访问令牌、私钥或个人隐私信息。
