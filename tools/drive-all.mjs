#!/usr/bin/env node
/**
 * 最小外部驱动示例：不依赖 tools/lib，只靠 puppeteer-core + Chrome + cases.json
 * 就能完成"注入 hook -> 点几下 -> 断言属性/请求"的回归。
 *
 * 外部脚本（Python/Go/CDP 自研驱动）可以照这个思路复制：它只消费两条稳定契约：
 *   1. 仓库根目录的 cases.json（靶场清单、动作、断言）；
 *   2. 靶场页面是静态 HTML，hook 需要在 document-start 注入。
 *
 * 用法：
 *   node drive-all.mjs            跑全部靶场
 *   node drive-all.mjs one-time-token
 *
 * 退出码：0 全过，1 有失败。
 */

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {startServer, launchBrowser} from './lib/server.mjs';
import {attachRecorder, runAssertions, runActions} from './lib/verify-core.mjs';

const toolsDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(toolsDir, '..');

function loadIndex() {
    const indexPath = path.join(repoRoot, 'cases.json');
    if (!fs.existsSync(indexPath)) {
        throw new Error('缺少 cases.json，请先运行 node tools/export-index.mjs');
    }
    return JSON.parse(fs.readFileSync(indexPath, 'utf8'));
}

async function main() {
    const only = process.argv.slice(2);
    const index = loadIndex();
    const hookSource = fs.readFileSync(path.join(repoRoot, index.hook.file), 'utf8');
    const targets = only.length
        ? index.cases.filter(item => only.includes(item.slug))
        : index.cases;

    const server = await startServer(repoRoot, index.cases.flatMap(item => item.mock || []));
    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    const browser = await launchBrowser();

    let failed = false;
    try {
        for (const item of targets) {
            const page = await browser.newPage();
            await page.evaluateOnNewDocument(hookSource);
            await page.setRequestInterception(true);
            page.on('request', request => {
                const url = request.url();
                if (url.startsWith(baseUrl) || url.startsWith('data:') || url.startsWith('about:')) {
                    request.continue();
                } else {
                    request.abort();
                }
            });

            const failures = [];
            const results = [];
            for (const [stepIndex, step] of item.steps.entries()) {
                const recorder = attachRecorder(page);
                const before = failures.length;
                try {
                    await page.goto(`${baseUrl}/${item.page}`, {waitUntil: 'load', timeout: 30000});
                    await new Promise(resolve => setTimeout(resolve, 150));
                    await runActions(page, step.actions || []);
                    const outcome = await runAssertions({
                        page, step, recorder, slug: item.slug, index: stepIndex, baseUrl,
                    });
                    results.push(...outcome.results);
                    failures.push(...outcome.failures);
                } catch (error) {
                    failures.push(`[${item.slug}#${stepIndex + 1}] ${error.message}`);
                } finally {
                    recorder.detach();
                }
                if (failures.length > before) {
                    // 单步失败即可继续尝试后续步骤，但最终会失败
                }
            }
            await page.close();

            const ok = failures.length === 0;
            console.log(`${ok ? '✓' : '✗'} ${item.slug}`);
            results.forEach(line => console.log(`   ${line}`));
            failures.forEach(line => console.log(`   ${line}`));
            if (!ok) {
                failed = true;
            }
        }
    } finally {
        await browser.close();
        server.close();
    }

    if (failed) {
        console.error('\n外部驱动验收失败');
        process.exit(1);
    }
    console.log('\n外部驱动验收通过');
}

main().catch(error => {
    console.error(error.stack || error.message);
    process.exit(1);
});
