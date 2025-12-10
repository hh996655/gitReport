# Git Weekly Report Generator

一个纯 Node.js 实现的命令行工具，用于自动生成本周 Git 提交的周报 Markdown 文件。

## 功能特性

### 📊 智能统计
- 自动检测仓库类型：普通单仓库或 Monorepo
- 统计本周（周一至周日）所有 Git 提交
- 按项目/模块分组输出统计结果
- 统计每位贡献者的提交次数、新增行数、删除行数

### ✨ 智能处理
- 基于本地时区计算时间范围
- 智能提取 commit message 主题，去除常见前缀（feat:, fix:, [WIP], etc.）
- 自动去重并列出主要改动点（最多 5 条）
- 支持 Conventional Commits 规范

### 📝 美观报告
- 生成清晰的 Markdown 格式报告
- 包含详细的统计总结
- 支持项目概览和贡献者排名
- 可自定义输出文件路径

## 系统要求

- Node.js 14.x 或更高版本
- Git 2.x 或更高版本（需配置全局用户名）
- 仅支持 Unix-like 系统（Linux、macOS）和 Windows

## 安装与配置

### 1. 下载脚本

将 `git-weekly-report.js` 脚本文件下载到本地。

### 2. 赋予执行权限（Unix-like 系统）

```bash
chmod +x git-weekly-report.js
```

### 3. （可选）添加到系统 PATH

将脚本文件移动到系统 PATH 中的目录，以便可以在任何地方直接运行。

**Unix-like 系统：**
```bash
sudo mv git-weekly-report.js /usr/local/bin/
```

**Windows：**
1. 将脚本文件移动到某个目录（如 `C:\tools`）
2. 将该目录添加到系统环境变量 `Path` 中
3. 创建一个批处理文件 `git-weekly-report.bat` 包含以下内容：
   ```batch
   @node "C:\tools\git-weekly-report.js" %*
   ```

## 使用方法

### 基本用法

在 Git 仓库目录中直接运行：

```bash
git-weekly-report.js
```

或者使用完整路径：

```bash
node /path/to/git-weekly-report.js
```

### 命令行选项

```
git-weekly-report - 自动生成 Git 提交周报

使用方法:
  git-weekly-report [选项]

选项:
  -d, --directory <路径>   指定 Git 仓库目录 (默认: 当前目录)
  -o, --output <路径>      指定输出 Markdown 文件路径 (默认: ./weekly-report.md)
  -h, --help                 显示此帮助信息
  -v, --version              显示版本号

示例:
  git-weekly-report -d /path/to/repo -o ~/weekly-report.md
```

### 使用示例

1. **在当前目录生成周报**：
   ```bash
   git-weekly-report.js
   ```

2. **指定仓库目录**：
   ```bash
   git-weekly-report.js -d /path/to/your/git/repo
   ```

3. **指定输出文件路径**：
   ```bash
   git-weekly-report.js -o ~/Documents/weekly-report-2024.md
   ```

4. **同时指定目录和输出路径**：
   ```bash
   git-weekly-report.js -d /work/projects/my-app -o /work/reports/weekly.md
   ```

## 报告格式说明

生成的 Markdown 报告包含以下部分：

### 1. 报告概述

- 报告生成时间
- 报告周期（周一至周日）
- 仓库类型（单仓库或 Monorepo）
- 子仓库数量（仅 Monorepo）

### 2. 项目详细统计

每个项目包含：
- **项目概览**：总提交数、贡献者人数
- **贡献者统计**：表格形式展示每位贡献者的提交次数、新增行数、删除行数、净增行数
- **主要改动点**：去重后的 commit 主题列表（最多 5 条）

### 3. 统计总结

- 总项目数
- 总提交数
- 总新增行数
- 总删除行数
- 总净增行数
- 总贡献者人数

### 4. 总贡献者统计

所有项目的贡献者排名，按提交次数排序。

## 技术实现细节

### 仓库类型检测算法

1. **检查根目录**：判断当前目录是否为 Git 仓库
2. **检查子目录**：遍历所有子目录，判断是否包含 `.git` 目录
3. **特殊情况处理**：对于包含 `package.json` 的目录，检查其是否为独立仓库

### commit message 主题提取

支持去除的前缀类型：
- Conventional Commits 前缀：feat:, fix:, docs:, style:, refactor:, perf:, test:, chore:, revert:
- 工作进度前缀：[WIP], [FIX], [FEAT], [HOTFIX], [REFACTOR], [TEST]
- 标签前缀：#123:（Issue 号）
- 分支前缀：origin/master:

### 时间范围计算

- 基于本地时区计算本周一至周日
- 周一 00:00:00 至周日 23:59:59

## 常见问题

### Q: 为什么检测不到 Git 仓库？

A: 确保：
1. 你在正确的目录中运行脚本
2. 目录中包含 `.git` 子目录
3. 你有足够的权限访问该目录

### Q: 为什么没有生成任何统计数据？

A: 可能的原因：
1. 本周该仓库没有任何 Git 提交
2. 时间范围设置不正确（脚本默认统计本周一至周日）
3. Git 配置中没有设置全局用户名

### Q: 如何修改统计的时间范围？

A: 目前脚本固定统计本周一至周日。如需修改时间范围，可以直接编辑脚本中的 `getWeekRange()` 函数。

### Q: 支持 Windows 系统吗？

A: 是的，支持 Windows 系统。但是需要注意：
1. 在 Windows 上运行时，需要使用 `node git-weekly-report.js` 命令
2. 路径分隔符需要使用反斜杠 `\`
3. 可能需要以管理员身份运行

### Q: 统计的行数不准确怎么办？

A: Git 的行数统计是基于 diff 的结果，可能存在以下情况：
1. 空行和注释行都会被统计
2. 二进制文件不会统计行数
3. 重命名的文件可能会影响统计结果

## 许可证

MIT License

## 贡献

欢迎提交 Issue 和 Pull Request！

## 联系方式

如有问题或建议，请通过以下方式联系：
- 提交 Issue 到项目仓库
- 发送邮件到开发者邮箱
