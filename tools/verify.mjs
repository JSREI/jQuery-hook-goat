#!/usr/bin/env node
/**
 * 靶场自动化验收 CLI。
 *
 * 用法：
 *   node verify.mjs                      验收全部靶场
 *   node verify.mjs ajax-signature ...   只验收指定靶场
 *   node verify.mjs --json               只输出机器可读 JSON（不打印过程）
 *   node verify.mjs --report out.json    结果写入 JSON 报告（默认 reports/verify-report.json）
 *   node verify.mjs --hook path/to.js    指定注入的 hook 脚本（用于对比盲区）
 *   node verify.mjs --lint               先做 case.json 结构检查
 *
 * 设计目标：case.json 里的动作与断言是纯数据，任何语言/任何 CDP 驱动
 * 都可以照着同一份 case.json 复刻验收流程。
 */

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {listCaseSlugs, loadCase, loadAllCases} from './lib/cases.mjs';
import {lintCase} from './lib/lint.mjs';
import {prepareCase} from './lib/prepare.mjs';
import {startServer, launchBrowser} from './lib/server.mjs';
import {verifyCase} from './lib/verify-core.mjs';

const toolsDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(toolsDir, '..');

function parseArgs(argv) {
    const options = {slugs: [], json: false, lint: false, lintOnly: false, report: null, hookFile: null, verbose: false};
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--json') {
            options.json = true;
        } else if (arg === '--lint-only') {
            // 只做 case.json 结构检查，不需要 Chrome
            options.lint = true;
            options.lintOnly = true;
        } else if (arg === '--lint') {
            options.lint = true;
        } else if (arg === '--report') {
            options.report = argv[++i];
        } else if (arg === '--hook') {
            options.hookFile = argv[++i];
        } else if (arg === '--verbose') {
            options.verbose = true;
        } else if (arg.startsWith('-')) {
            throw new Error(`未知参数: ${arg}`);
        } else {
            options.slugs.push(arg);
        }
    }
    return options;
}

function applyLint(cases, options) {
    let failed = false;
    const reports = [];
    for (const manifest of cases) {
        const result = lintCase(repoRoot, manifest);
        reports.push(result);
        if (options.json) {
            // JSON 模式下由调用方汇总输出
            if (result.problems.length) {
                failed = true;
            }
            continue;
        }
        for (const problem of result.problems) {
            console.error(`✗ lint ${problem}`);
            failed = true;
        }
        for (const warning of result.warnings) {
            console.warn(`! lint ${warning}`);
        }
    }
    return {failed, reports};
}

async function main() {
    const options = parseArgs(process.argv.slice(2));
    const allSlugs = listCaseSlugs(repoRoot);
    const targets = options.slugs.length
        ? allSlugs.filter(slug => options.slugs.includes(slug))
        : allSlugs;

    if (targets.length === 0) {
        throw new Error(`没有找到靶场: ${options.slugs.join(', ')}`);
    }

    if (options.hookFile && !path.isAbsolute(options.hookFile)) {
        options.hookFile = path.resolve(repoRoot, options.hookFile);
    }

    const cases = targets.map(slug => loadCase(repoRoot, slug));

    if (options.lint) {
        const {failed, reports} = applyLint(cases, options);
        if (options.json) {
            const lintReport = {
                generatedAt: new Date().toISOString(),
                cases: reports.map(report => ({
                    file: report.file,
                    problems: report.problems,
                    warnings: report.warnings,
                })),
                summary: {
                    total: reports.length,
                    problems: reports.reduce((sum, report) => sum + report.problems.length, 0),
                    warnings: reports.reduce((sum, report) => sum + report.warnings.length, 0),
                },
            };
            const lintReportPath = options.report === null
                ? path.join(toolsDir, 'reports', 'lint.json')
                : path.resolve(toolsDir, options.report);
            fs.mkdirSync(path.dirname(lintReportPath), {recursive: true});
            fs.writeFileSync(lintReportPath, JSON.stringify(lintReport, null, 2) + '\n');
        }
        if (failed) {
            process.exit(1);
        }
        // --lint-only：结构检查完成后直接退出，不启动浏览器
        if (options.lintOnly) {
            if (!options.json) {
                console.log(`lint 通过（${reports.length} 个靶场）`);
            }
            return;
        }
    }

    // 运行时前置资源（见 lib/prepare.mjs，只允许静态文件）
    const prepared = [];
    for (const manifest of cases) {
        prepared.push(...prepareCase(repoRoot, manifest));
    }
    if (!options.json && prepared.length) {
        console.log(`[prepare] 写入 ${prepared.length} 个运行时文件: ${prepared.join(', ')}`);
    }

    // 所有 mock 汇总到静态服务器，未声明的路径一律 404
    const mocks = cases.flatMap(manifest => (manifest.mock || []).map(mock => ({...mock})));

    const server = await startServer(repoRoot, mocks);
    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    if (!options.json) {
        console.log(`本地服务: ${baseUrl}`);
    }

    let browser;
    let errored = false;
    try {
        browser = await launchBrowser();
    } catch (e) {
        console.error(e.message);
        server.close();
        process.exit(1);
    }

    const report = {
        generatedAt: new Date().toISOString(),
        baseUrl,
        hookFile: options.hookFile ? path.relative(repoRoot, options.hookFile) : 'hooks/jquery-hook-0.4.js',
        cases: [],
        summary: {total: 0, passed: 0, failed: 0},
    };

    try {
        for (const manifest of cases) {
            let outcome;
            try {
                outcome = await verifyCase({
                    browser, baseUrl, repoRoot, toolsDir, manifest, hookFile: options.hookFile,
                });
            } catch (e) {
                outcome = {
                    slug: manifest.slug, title: manifest.title, passed: false, steps: manifest.verify.length,
                    passedSteps: 0, durationMs: 0, failures: [`[${manifest.slug}] 验收异常: ${e.message}`],
                    results: [], consoleErrors: [],
                };
            }
            report.cases.push(outcome);
            report.summary.total += 1;
            if (outcome.passed) {
                report.summary.passed += 1;
            } else {
                report.summary.failed += 1;
                errored = true;
            }

            if (!options.json) {
                const label = outcome.passed ? '✓' : '✗';
                console.log(`\n${label} ${outcome.slug} (${outcome.passedSteps}/${outcome.steps} 步, ${outcome.durationMs}ms)`);
                outcome.results.forEach(line => console.log(`   ${line}`));
                outcome.failures.forEach(line => console.log(`   ${line}`));
                if (options.verbose) {
                    for (const error of outcome.consoleErrors) {
                        console.log(`   [console] ${error}`);
                    }
                }
            }
        }
    } finally {
        await browser.close();
        server.close();
    }

    const reportPath = options.report === null
        ? path.join(toolsDir, 'reports', 'verify-report.json')
        : path.resolve(toolsDir, options.report);
    fs.mkdirSync(path.dirname(reportPath), {recursive: true});
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');

    if (options.json) {
        console.log(JSON.stringify(report, null, 2));
    } else {
        console.log(`\n验收报告: ${path.relative(repoRoot, reportPath)}`);
        console.log(`合计 ${report.summary.total} 个靶场：通过 ${report.summary.passed}，失败 ${report.summary.failed}`);
    }

    if (errored) {
        if (!options.json) {
            console.error('\n验收失败');
        }
        process.exit(1);
    }
    if (!options.json) {
        console.log('\n全部靶场验收通过');
    }
}

main().catch(error => {
    console.error(error.stack || error.message);
    process.exit(1);
});

// 供外部脚本/测试复用的导出
export {loadAllCases, listCaseSlugs};
