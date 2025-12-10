# Git Weekly Report Generator - 快速开始

## 10 分钟快速上手

### 1. 检查环境

首先确认你的系统中已经安装了 Node.js 和 Git：

```bash
# 检查 Node.js 版本
node --version
# 应该输出：v14.x 或更高版本

# 检查 Git 版本
git --version
# 应该输出：v2.x 或更高版本
```

### 2. 下载脚本

下载 `git-weekly-report.js` 脚本到你的本地目录：

```bash
# 使用 curl 下载（如果安装了的话）
curl -O https://example.com/git-weekly-report.js

# 或者使用 wget
wget https://example.com/git-weekly-report.js

# 或者直接在浏览器中下载并保存
```

### 3. 赋予执行权限（Linux/macOS）

```bash
chmod +x git-weekly-report.js
```

### 4. 运行脚本

现在你可以在任何 Git 仓库目录中运行脚本：

```bash
# 进入你的 Git 仓库目录
cd /path/to/your/git/repo

# 运行脚本
node git-weekly-report.js

# 或者如果已经添加到 PATH，可以直接运行
git-weekly-report.js
```

### 5. 查看报告

脚本运行完成后，会在当前目录生成一个 `weekly-report.md` 文件。你可以使用任何 Markdown 查看器打开它：

```bash
# 使用 VS Code 打开
code weekly-report.md

# 或者使用其他 Markdown 查看器
```

## 常用命令示例

### 1. 生成当前仓库的周报

```bash
cd my-project
node /path/to/git-weekly-report.js
```

### 2. 指定仓库目录和输出文件

```bash
node git-weekly-report.js -d /work/my-project -o /work/reports/weekly.md
```

### 3. 在 Windows 上使用

```cmd
cd C:\work\my-project
node C:\tools\git-weekly-report.js
```

## 报告示例

脚本会生成类似这样的 Markdown 报告：

```markdown
# 本周 Git 提交周报

报告生成时间: 2024/12/10 16:30:00
报告周期: 2024-12-09 至 2024-12-15
仓库类型: 普通单仓库

---

## my-project

### 项目概览
- 总提交数: 12
- 贡献者人数: 2

### 贡献者统计

| 贡献者 | 提交次数 | 新增行数 | 删除行数 | 净增行数 |
|--------|----------|----------|----------|----------|
| Zhang San | 8 | +1234 | -234 | +1000 |
| Li Si | 4 | +567 | -123 | +444 |

### 主要改动点
1. 优化用户登录流程
2. 修复移动端响应式布局
3. 添加深色模式支持

---

# 统计总结

- 总项目数: 1
- 总提交数: 12
- 总新增行数: +1801
- 总删除行数: -357
- 总净增行数: +1444
- 总贡献者人数: 2
```

## 常见问题快速解决

### Q: 提示 "未检测到 Git 仓库"

A: 确保你在正确的 Git 仓库目录中运行脚本，目录中应该包含 `.git` 子目录。

### Q: 生成的报告为空

A: 检查是否本周该仓库没有任何 Git 提交，或者时间范围设置是否正确。

### Q: 在 Windows 上无法运行

A: 确保使用 `node git-weekly-report.js` 命令，并且 Node.js 已经正确安装并添加到环境变量中。

### Q: 统计的行数不准确

A: Git 的行数统计是基于 diff 结果的近似值，这是正常现象。

## 下一步

- 查看完整的 [README.md](README.md) 文件，了解更多功能和配置选项
- 定制脚本以满足你的特定需求
- 为项目贡献代码或提出改进建议

祝你使用愉快！
