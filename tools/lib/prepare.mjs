/**
 * 运行时前置资源。
 *
 * 靶场如果需要把二进制/大文件资源放进页面，可以把静态内容写进 case.json 的
 * prerequisites.files，由构建与验收在启动前铺到靶场目录下。这里刻意**不支持**
 * 执行命令：case.json 会随 PR 进入 CI，让 case.json 能跑任意命令等于把 CI 交给
 * 外部输入。需要运行时产物时，请把产物直接提交到仓库。
 */

import fs from 'node:fs';
import path from 'node:path';

/**
 * @param repoRoot {string}
 * @param manifest {object} loadCase() 的返回值
 * @returns {string[]} 实际写入的文件（相对路径），便于日志
 */
export function prepareCase(repoRoot, manifest) {
    const written = [];
    const files = manifest.prerequisites?.files || [];
    for (const entry of files) {
        if (!entry || typeof entry.path !== 'string') {
            continue;
        }
        // 只允许写到靶场目录内部，防止 ../ 越界
        const target = path.resolve(repoRoot, manifest.slug, entry.path);
        const caseDir = path.resolve(repoRoot, manifest.slug) + path.sep;
        if (!target.startsWith(caseDir)) {
            throw new Error(`${manifest.slug}: prerequisites 路径越界 ${entry.path}`);
        }
        if (fs.existsSync(target) && !entry.force) {
            continue;
        }
        fs.mkdirSync(path.dirname(target), {recursive: true});
        const content = entry.base64
            ? Buffer.from(entry.base64, 'base64')
            : Buffer.from(entry.content ?? '', 'utf8');
        fs.writeFileSync(target, content);
        written.push(path.relative(repoRoot, target));
    }
    return written;
}

/**
 * 校验 prerequisites 的声明格式，构建阶段调用
 */
export function checkPrerequisites(manifest) {
    const problems = [];
    for (const entry of manifest.prerequisites?.files || []) {
        if (!entry.path) {
            problems.push(`${manifest.slug}: prerequisites.files 缺少 path`);
        }
        if (!entry.content && !entry.base64) {
            problems.push(`${manifest.slug}: prerequisites.files[${entry.path}] 缺少 content/base64`);
        }
    }
    return problems;
}
