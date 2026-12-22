# 《候场》云端开发入口

项目根目录是 `HouChang_M0/`。从仓库根运行下面的命令。工程内的说明以项目根为工作目录。

## 接手任务

1. 先读 `HouChang_M0/AGENTS.md`、`HouChang_M0/README.md`、`HouChang_M0/TASKS.md`。任务书中的后续建议按本次用户指定范围执行。
2. 处理规则时再读 `HouChang_M0/HC_K1/AGENTS.md` 和 `HouChang_M0/HC_K1/notes/设定增量08-全游戏规范.md`。用 `python3 -B HouChang_M0/HC_K1/lookup.py --spec 关键词` 定位确认项。资料只维护这一份 K1。
3. 以用户最新明确决定为先。第 09 章部分已定，第 16 章是讨论稿。旧试验、参考摘要、未填费用与样例数值均保留各自状态。区分公共编号与技能 H 键。
4. 更新角色或技能来源后执行 `node HouChang_M0/tools/sync-data.cjs --write`。更新规范正文时同步章节状态与摘要，再执行 `python3 -B HouChang_M0/HC_K1/build_reader.py`。只在相应来源有变动时重建。

## 验收

- 在修改前后运行 `make test`。基础回归不依赖浏览器或联网安装。没有 Make 时见根目录 README 中的等价命令。
- 更改界面或素材时，另用 `make browser` 复核断网加载、桌面和触屏操作、试走、存档与导入导出。缺少浏览器时说明未验证项。
- `make verify` 核对初次导入的副本，开发修改后出现差异属正常情况。发行时用 `make package` 为导出副本生成校验清单。
- 使用中文报告改动、实测结果、复现步骤和待定问题。仓库公开，提交前检查个人链接、凭据和运行时私有文件。
