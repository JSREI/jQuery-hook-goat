#!/usr/bin/env node
/**
 * 导出机器可读的靶场索引，供外部脚本（Python / Go / 自研 CDP 驱动）做全量回归。
 *
 * 产物：仓库根目录 cases.json
 *
 * 设计约束：
 *  - 不包含时间戳，保证同一份源码每次导出结果一致，便于 CI 用 git diff 校验；
 *  - 动作与断言原样透出 case.json，外部驱动不需要理解靶场实现；
 *  - 额外给出 hookExpectation：一眼看出该靶场是"应当被 Hook 标记"还是"预期盲区"；
 *    - marked：正常标记；
 *    - blind：核心结论是 Hook 看不到（盲区靶场，含对照步骤）；
 *    - none：只断言请求/全局变量，不涉及 DOM 属性。
 *
 * 用法：
 *   node export-index.mjs          写出 cases.json
 *   node export-index.mjs --check  只校验 cases.json 是否最新
 *   node export-index.mjs --stdout 打印到标准输出
 */

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadAllCases, sortCases} from './lib/cases.mjs';

const toolsDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(toolsDir, '..');
const outputPath = path.join(repoRoot, 'cases.json');
const SITE_BASE = 'https://jsrei.github.io/jQuery-hook-goat';

/**
 * 靶场的 Hook 预期：
 *  - marked：正常标记；
 *  - blind：核心结论就是 Hook 看不到（盲区靶场）；
 *  - none：只断言请求/全局变量，不涉及 DOM 属性。
 *
 * 优先读取 case.json 显式声明，避免"存在对照无标记断言"被误判成盲区。
 */
function hookExpectation(manifest) {
    if (manifest.hookExpectation) {
        return manifest.hookExpectation;
    }
    const marked = manifest.verify.some(step => step.expectElementAttr || step.expectGlobal);
    return marked ? 'marked' : 'none';
}

function buildIndex(cases) {
    return {
        version: 1,
        description: 'jQuery Hook Goat 靶场索引：动作与断言均为纯数据，任何语言都可以照着复刻验收。',
        hook: {
            file: 'tools/hooks/jquery-hook-0.4.js',
            version: '0.4',
            attrPrefix: 'cc11001100',
            globalPrefix: 'cc11001100__',
        },
        verifyCommand: 'node tools/verify.mjs --json --report tools/reports/verify-report.json',
        reportSchema: 'tools/reports/verify-report.json',
        total: cases.length,
        cases: cases.map(manifest => ({
            slug: manifest.slug,
            title: manifest.title,
            difficulty: manifest.difficulty,
            order: manifest.order ?? 999,
            onlineUrl: `${SITE_BASE}/${manifest.slug}/${manifest.slug}.html`,
            page: `${manifest.slug}/${manifest.slug}.html`,
            summary: manifest.summary,
            goal: manifest.goal,
            skills: manifest.skills,
            hookExpectation: hookExpectation(manifest),
            mock: manifest.mock || [],
            steps: manifest.verify,
        })),
    };
}

function main() {
    const checkMode = process.argv.includes('--check');
    const stdoutMode = process.argv.includes('--stdout');

    const cases = sortCases(loadAllCases(repoRoot));
    const index = buildIndex(cases);
    const json = JSON.stringify(index, null, 2) + '\n';

    if (stdoutMode) {
        console.log(json);
        return;
    }
    if (checkMode) {
        const current = fs.existsSync(outputPath) ? fs.readFileSync(outputPath, 'utf8') : null;
        if (current !== json) {
            console.error('cases.json 与 case.json 不一致，请运行 node tools/export-index.mjs 并提交');
            process.exit(1);
        }
        console.log(`cases.json 已是最新（${cases.length} 个靶场）`);
        return;
    }
    fs.writeFileSync(outputPath, json);
    console.log(`cases.json 已导出（${cases.length} 个靶场）`);
}

main();
