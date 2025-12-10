#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

// 命令行参数解析
const args = process.argv.slice(2);
const options = {
  output: './weekly-report.md',
  directory: process.cwd()
};

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '-o' || arg === '--output') {
    options.output = args[++i];
  } else if (arg === '-d' || arg === '--directory') {
    options.directory = args[++i];
  } else if (arg === '-h' || arg === '--help') {
    printHelp();
    process.exit(0);
  } else if (arg === '-v' || arg === '--version') {
    console.log('git-weekly-report v1.0.0');
    process.exit(0);
  }
}

function printHelp() {
  console.log(`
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
`);
}

// 获取本周的时间范围（周一至周日）
function getWeekRange() {
  const now = new Date();
  const day = now.getDay(); // 0 = 周日, 1 = 周一, ..., 6 = 周六

  // 计算周一的日期
  const monday = new Date(now);
  monday.setDate(now.getDate() - (day === 0 ? 6 : day - 1));
  monday.setHours(0, 0, 0, 0);

  // 计算周日的日期
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  return {
    start: monday,
    end: sunday,
    format: (date) => date.toISOString().split('T')[0] // YYYY-MM-DD
  };
}

// 检测目录是否为 Git 仓库
function isGitRepo(dir) {
  try {
    fs.accessSync(path.join(dir, '.git'), fs.constants.F_OK);
    return true;
  } catch (err) {
    return false;
  }
}

// 检测是否为 monorepo
function detectRepoType(rootDir) {
  const gitRepos = [];

  // 检查根目录是否为 Git 仓库
  if (isGitRepo(rootDir)) {
    gitRepos.push({
      name: path.basename(rootDir),
      path: rootDir
    });
  }

  // 检查子目录
  const entries = fs.readdirSync(rootDir, { withFileTypes: true });
  const subdirs = entries.filter(entry => entry.isDirectory()).map(entry => entry.name);

  for (const subdir of subdirs) {
    if (subdir === '.git') continue; // 跳过根目录的 .git

    const subdirPath = path.join(rootDir, subdir);

    // 检查是否为 Git 仓库
    if (isGitRepo(subdirPath)) {
      gitRepos.push({
        name: subdir,
        path: subdirPath
      });
      continue;
    }

    // 检查是否包含 package.json 且是独立仓库（通过查看是否有 .git 目录）
    const packageJsonPath = path.join(subdirPath, 'package.json');
    if (fs.existsSync(packageJsonPath)) {
      // 检查当前子目录或其父目录是否有 .git
      let currentPath = subdirPath;
      while (currentPath !== rootDir && path.dirname(currentPath) !== currentPath) {
        if (isGitRepo(currentPath)) {
          gitRepos.push({
            name: subdir,
            path: currentPath
          });
          break;
        }
        currentPath = path.dirname(currentPath);
      }
    }
  }

  if (gitRepos.length === 0) {
    throw new Error('未检测到 Git 仓库');
  }

  // 如果根目录是 Git 仓库且没有其他子仓库，则视为单仓库
  if (gitRepos.length === 1 && gitRepos[0].path === rootDir) {
    return {
      type: 'single',
      repos: gitRepos
    };
  }

  // 否则视为 monorepo
  return {
    type: 'monorepo',
    repos: gitRepos.filter(repo => repo.path !== rootDir) // 排除根仓库，只保留子仓库
  };
}

// 获取 Git 提交统计
function getGitStats(repoPath, startDate, endDate) {
  const stats = {
    authors: {},
    commitMessages: []
  };

  try {
    // 获取指定时间范围内的提交哈希
    const since = startDate.toISOString();
    const until = endDate.toISOString();

    const logCmd = `git log --since="${since}" --until="${until}" --format="%h,%an,%s"`;
    const logOutput = execSync(logCmd, { cwd: repoPath, encoding: 'utf8' });

    const lines = logOutput.split('\n').filter(line => line.trim());

    for (const line of lines) {
      const [hash, author, subject] = line.split(',', 3);

      // 初始化作者统计
      if (!stats.authors[author]) {
        stats.authors[author] = {
          commits: 0,
          additions: 0,
          deletions: 0
        };
      }

      // 统计提交次数
      stats.authors[author].commits++;

      // 记录 commit message（用于后续主题提取）
      stats.commitMessages.push(subject);

      // 获取提交的详细统计（新增/删除行数）
      try {
        const diffCmd = `git show --stat=${hash}`;
        const diffOutput = execSync(diffCmd, { cwd: repoPath, encoding: 'utf8' });

        // 匹配统计行，如 "10 files changed, 200 insertions(+), 100 deletions(-)"
        const statMatch = diffOutput.match(/(\d+)\s+insertions?\(\+\),?\s*(\d+)?\s*deletions?\(-\)?/);
        if (statMatch) {
          const additions = parseInt(statMatch[1]) || 0;
          const deletions = parseInt(statMatch[2]) || 0;

          stats.authors[author].additions += additions;
          stats.authors[author].deletions += deletions;
        }
      } catch (diffError) {
        // 如果获取详细统计失败，跳过
        continue;
      }
    }

  } catch (logError) {
    // 如果没有提交记录，返回空统计
    return stats;
  }

  return stats;
}

// 提取 commit message 主题（去除常见前缀）
function extractThemes(messages) {
  const prefixes = [
    // 常见的 Conventional Commits 前缀
    /^feat[:\s]/i,
    /^fix[:\s]/i,
    /^docs[:\s]/i,
    /^style[:\s]/i,
    /^refactor[:\s]/i,
    /^perf[:\s]/i,
    /^test[:\s]/i,
    /^chore[:\s]/i,
    /^revert[:\s]/i,

    // 常见的其他前缀
    /^\[WIP\][:\s]/i,
    /^\[FIX\][:\s]/i,
    /^\[FEAT\][:\s]/i,
    /^\[HOTFIX\][:\s]/i,
    /^\[REFACTOR\][:\s]/i,
    /^\[TEST\][:\s]/i,

    // 标签前缀
    /^#\d+[:\s]/i,

    // 分支前缀
    /^origin\/[^:]+[:\s]/i
  ];

  const themes = {};

  for (const message of messages) {
    let processed = message.trim();

    // 去除常见前缀
    for (const prefix of prefixes) {
      if (prefix.test(processed)) {
        processed = processed.replace(prefix, '').trim();
        break;
      }
    }

    // 限制主题长度
    if (processed.length > 100) {
      processed = processed.substring(0, 97) + '...';
    }

    // 合并相似主题（简单去重）
    themes[processed] = (themes[processed] || 0) + 1;
  }

  // 按出现次数排序，返回最多 5 个主题
  return Object.entries(themes)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([theme]) => theme);
}

// 生成 Markdown 报告
function generateMarkdown(repoType, reposStats, weekRange) {
  let markdown = `# 本周 Git 提交周报

报告生成时间: ${new Date().toLocaleString()}
报告周期: ${weekRange.format(weekRange.start)} 至 ${weekRange.format(weekRange.end)}
仓库类型: ${repoType === 'single' ? '普通单仓库' : 'Monorepo'}`;

  // 如果是 monorepo，统计总仓库数
  if (repoType === 'monorepo') {
    markdown += `
子仓库数量: ${reposStats.length}`;
  }

  markdown += `\n\n---\n\n`;

  // 按项目输出统计
  reposStats.forEach(({ repoName, stats }) => {
    markdown += `## ${repoName}\n\n`;

    // 统计该项目的总提交数和贡献者数
    const totalCommits = Object.values(stats.authors).reduce((sum, a) => sum + a.commits, 0);
    const contributorCount = Object.keys(stats.authors).length;

    markdown += `### 项目概览\n`;
    markdown += `- 总提交数: ${totalCommits}\n`;
    markdown += `- 贡献者人数: ${contributorCount}\n\n`;

    // 如果有提交记录，输出贡献者统计
    if (totalCommits > 0) {
      markdown += `### 贡献者统计\n\n`;
      markdown += `| 贡献者 | 提交次数 | 新增行数 | 删除行数 | 净增行数 |\n`;
      markdown += `|--------|----------|----------|----------|----------|\n`;

      // 按提交次数排序贡献者
      const sortedAuthors = Object.entries(stats.authors).sort((a, b) => b[1].commits - a[1].commits);

      sortedAuthors.forEach(([author, authorStats]) => {
        const netAdditions = authorStats.additions - authorStats.deletions;
        markdown += `| ${author} | ${authorStats.commits} | +${authorStats.additions} | -${authorStats.deletions} | ${netAdditions >= 0 ? '+' : ''}${netAdditions} |\n`;
      });

      // 提取主题
      const themes = extractThemes(stats.commitMessages);

      if (themes.length > 0) {
        markdown += `\n### 主要改动点\n`;
        themes.forEach((theme, index) => {
          markdown += `${index + 1}. ${theme}\n`;
        });
      }
    } else {
      markdown += `### 无提交记录\n`;
      markdown += `本周该项目没有任何 Git 提交。\n`;
    }

    markdown += `\n---\n\n`;
  });

  // 添加统计总结
  const allAuthors = {};
  let totalAllCommits = 0;
  let totalAllAdditions = 0;
  let totalAllDeletions = 0;

  reposStats.forEach(({ stats }) => {
    Object.entries(stats.authors).forEach(([author, authorStats]) => {
      if (!allAuthors[author]) {
        allAuthors[author] = {
          commits: 0,
          additions: 0,
          deletions: 0
        };
      }
      allAuthors[author].commits += authorStats.commits;
      allAuthors[author].additions += authorStats.additions;
      allAuthors[author].deletions += authorStats.deletions;
    });

    totalAllCommits += Object.values(stats.authors).reduce((sum, a) => sum + a.commits, 0);
    totalAllAdditions += Object.values(stats.authors).reduce((sum, a) => sum + a.additions, 0);
    totalAllDeletions += Object.values(stats.authors).reduce((sum, a) => sum + a.deletions, 0);
  });

  markdown += `# 统计总结\n\n`;
  markdown += `- 总项目数: ${reposStats.length}\n`;
  markdown += `- 总提交数: ${totalAllCommits}\n`;
  markdown += `- 总新增行数: +${totalAllAdditions}\n`;
  markdown += `- 总删除行数: -${totalAllDeletions}\n`;
  markdown += `- 总净增行数: ${totalAllAdditions - totalAllDeletions >= 0 ? '+' : ''}${totalAllAdditions - totalAllDeletions}\n`;
  markdown += `- 总贡献者人数: ${Object.keys(allAuthors).length}\n\n`;

  // 如果有贡献者，输出总贡献者统计
  if (Object.keys(allAuthors).length > 0) {
    markdown += `## 总贡献者统计\n\n`;
    markdown += `| 贡献者 | 提交次数 | 新增行数 | 删除行数 | 净增行数 |\n`;
    markdown += `|--------|----------|----------|----------|----------|\n`;

    // 按提交次数排序贡献者
    const sortedAllAuthors = Object.entries(allAuthors).sort((a, b) => b[1].commits - a[1].commits);

    sortedAllAuthors.forEach(([author, authorStats]) => {
      const netAdditions = authorStats.additions - authorStats.deletions;
      markdown += `| ${author} | ${authorStats.commits} | +${authorStats.additions} | -${authorStats.deletions} | ${netAdditions >= 0 ? '+' : ''}${netAdditions} |\n`;
    });
  }

  // 添加脚注
  markdown += `\n---\n\n`;
  markdown += `* 报告由 git-weekly-report 自动生成\n`;
  markdown += `* 数据基于本地 Git 仓库提交记录\n`;
  markdown += `* 时间范围按本地时区计算`;

  return markdown;
}

// 主函数
function main() {
  try {
    console.log('开始生成 Git 周报...');

    // 检查指定目录是否存在
    if (!fs.existsSync(options.directory)) {
      throw new Error(`指定目录不存在: ${options.directory}`);
    }

    // 获取本周时间范围
    const weekRange = getWeekRange();
    console.log(`报告周期: ${weekRange.format(weekRange.start)} 至 ${weekRange.format(weekRange.end)}`);

    // 检测仓库类型
    const repoInfo = detectRepoType(options.directory);
    console.log(`仓库类型: ${repoInfo.type === 'single' ? '普通单仓库' : 'Monorepo'}`);
    console.log(`项目数量: ${repoInfo.repos.length}`);

    // 获取每个仓库的统计信息
    const reposStats = [];

    for (const repo of repoInfo.repos) {
      console.log(`正在处理项目: ${repo.name}`);

      const stats = getGitStats(repo.path, weekRange.start, weekRange.end);
      const commitCount = Object.values(stats.authors).reduce((sum, a) => sum + a.commits, 0);

      console.log(`\t提交次数: ${commitCount}`);
      console.log(`\t贡献者人数: ${Object.keys(stats.authors).length}`);

      reposStats.push({
        repoName: repo.name,
        stats: stats
      });
    }

    // 生成 Markdown 报告
    const markdown = generateMarkdown(repoInfo.type, reposStats, weekRange);

    // 写入文件
    const outputPath = path.resolve(options.output);
    fs.writeFileSync(outputPath, markdown, 'utf8');

    console.log(`\n周报生成完成！`);
    console.log(`报告文件: ${outputPath}`);

  } catch (error) {
    console.error(`\n生成周报失败: ${error.message}`);
    process.exit(1);
  }
}

// 启动主函数
main();
