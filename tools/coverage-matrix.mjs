#!/usr/bin/env node
/**
 * 生成 Hook 覆盖矩阵。
 *
 * 回答两个问题：
 *  1. 当前靶场覆盖了哪些 jQuery 机制（事件类型 / 绑定方式 / 全局层）？
 *  2. 每种机制下，hook 0.4 是"能标记"还是"盲区"？
 *
 * 数据完全来自 case.json 的 skills 与 verify 断言，不手写表格。
 *
 * 用法：
 *   node coverage-matrix.mjs          写入 docs/HOOK-COVERAGE.md
 *   node coverage-matrix.mjs --check  校验文件是否最新（CI 用）
 *   node coverage-matrix.mjs --stdout 打印到终端
 */

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadAllCases, sortCases} from './lib/cases.mjs';

const toolsDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(toolsDir, '..');
const outputPath = path.join(repoRoot, 'docs', 'HOOK-COVERAGE.md');

/**
 * 机制分类：按 skills 关键词归组，便于回答"还缺什么"。
 */
const MECHANISMS = [
    {key: 'event-click', label: 'click / 简写', pattern: /click|简写/},
    {key: 'event-keyboard', label: '键盘事件', pattern: /keydown|keyup|press|键盘/},
    {key: 'event-form', label: '表单事件（change/input/blur）', pattern: /change|input|blur|失焦/},
    {key: 'event-pointer', label: '指针事件（mousedown/mouseenter/contextmenu）', pattern: /mousedown|mouseenter|contextmenu|拖拽|悬停|右键/},
    {key: 'binding-delegate', label: '事件委托', pattern: /委托|delegate/},
    {key: 'binding-namespace', label: '命名空间', pattern: /命名空间|namespace/},
    {key: 'binding-multi', label: '多事件 / 共用回调', pattern: /多事件|共用回调|空格/},
    {key: 'binding-trigger', label: 'trigger / 自定义事件', pattern: /trigger|自定义事件/},
    {key: 'binding-one', label: 'one / off', pattern: /one|off|一次性/},
    {key: 'binding-native', label: '原生监听混用', pattern: /addEventListener|原生/},
    {key: 'data-flow', label: '数据流（each / 序列化）', pattern: /each|数据流|序列化|JSON/},
    {key: 'global-ajax', label: '全局 Ajax 层', pattern: /ajaxSetup|ajaxPrefilter|全局/},
    {key: 'debounce', label: '防抖 / 定时器', pattern: /防抖|debounce|定时器/},
    {key: 'response', label: '响应解密', pattern: /解密|AES/},
];

function classify(manifest) {
    const text = (manifest.skills || []).join(' ') + ' ' + (manifest.goal || '');
    const matched = MECHANISMS.filter(item => item.pattern.test(text)).map(item => item.key);
    return matched.length ? matched : ['other'];
}

function buildMatrix(cases) {
    const buckets = new Map(MECHANISMS.map(item => [item.key, {label: item.label, cases: []}]));
    buckets.set('other', {label: '其他', cases: []});

    for (const manifest of cases) {
        for (const key of classify(manifest)) {
            const bucket = buckets.get(key) || buckets.get('other');
            bucket.cases.push({
                slug: manifest.slug,
                title: manifest.title,
                difficulty: manifest.difficulty,
                hookExpectation: manifest.hookExpectation
                    || (manifest.verify.some(step => step.expectElementAttr || step.expectGlobal) ? 'marked' : 'none'),
            });
        }
    }

    const marked = cases.filter(manifest =>
        (manifest.hookExpectation) === 'marked'
        || (!manifest.hookExpectation && manifest.verify.some(step => step.expectElementAttr || step.expectGlobal)));
    const blind = cases.filter(manifest => manifest.hookExpectation === 'blind');

    const lines = [];
    lines.push('# jQuery Hook 覆盖矩阵');
    lines.push('');
    lines.push('> 本文件由 `node tools/coverage-matrix.mjs` 自动生成，请勿手改。');
    lines.push('');
    lines.push(`- 靶场总数：**${cases.length}**`);
    lines.push(`- Hook 可正常标记：**${marked.length}**`);
    lines.push(`- 预期盲区（靶场结论就是"Hook 看不到"）：**${blind.length}**`);
    lines.push('');
    lines.push('## 机制覆盖');
    lines.push('');
    lines.push('| 机制 | 靶场数 | 靶场 |');
    lines.push('| --- | --- | --- |');
    for (const [, bucket] of buckets) {
        if (bucket.cases.length === 0) {
            continue;
        }
        const list = bucket.cases
            .map(item => `[${item.title.replace(/靶场$/, '')}](${item.slug}/README.md)${item.hookExpectation === 'blind' ? '（盲区）' : ''}`)
            .join('、');
        lines.push(`| ${bucket.label} | ${bucket.cases.length} | ${list} |`);
    }
    lines.push('');
    lines.push('## 盲区清单');
    lines.push('');
    if (blind.length === 0) {
        lines.push('当前没有声明为盲区的靶场。');
    } else {
        lines.push('| 靶场 | 盲区原因 | 兜底手段 |');
        lines.push('| --- | --- | --- |');
        const reasons = {
            'object-form-event': ['`on({...})` 对象式绑定', 'XHR 断点 / 全局搜索'],
            'one-time-token': ['`.one()` 未被包装', 'XHR 断点 / 搜索 `.one(`'],
            'multi-space-event': ['同一回调多事件只记第一个（`storeToWindow` 缓存缺陷）', '全局变量 / XHR 断点'],
            'custom-event-sign': ['`$(document)` 非元素节点，`attr` 静默失败', '全局变量 `cc11001100__appsubmit__*` / 搜索 `trigger`'],
        };
        for (const manifest of blind) {
            const [reason, fallback] = reasons[manifest.slug] || ['见靶场 Writeup', '断点 / 全局搜索'];
            lines.push(`| [${manifest.title}](${manifest.slug}/README.md) | ${reason} | ${fallback} |`);
        }
    }
    lines.push('');
    lines.push('## 尚未覆盖的机制（可继续增加靶场）');
    lines.push('');
    const missing = [...buckets.entries()]
        .filter(([key, bucket]) => key !== 'other' && bucket.cases.length === 0)
        .map(([, bucket]) => bucket.label);
    lines.push(missing.length
        ? missing.map(label => `- ${label}`).join('\n')
        : '- 暂无（当前分类均已覆盖）');
    lines.push('');
    return lines.join('\n');
}

function main() {
    const checkMode = process.argv.includes('--check');
    const stdoutMode = process.argv.includes('--stdout');
    const cases = sortCases(loadAllCases(repoRoot));
    const markdown = buildMatrix(cases);

    if (stdoutMode) {
        console.log(markdown);
        return;
    }
    if (checkMode) {
        const current = fs.existsSync(outputPath) ? fs.readFileSync(outputPath, 'utf8') : null;
        if (current !== markdown) {
            console.error('docs/HOOK-COVERAGE.md 不是最新，请运行 node tools/coverage-matrix.mjs 并提交');
            process.exit(1);
        }
        console.log(`docs/HOOK-COVERAGE.md 已是最新（${cases.length} 个靶场）`);
        return;
    }
    fs.mkdirSync(path.dirname(outputPath), {recursive: true});
    fs.writeFileSync(outputPath, markdown);
    console.log(`覆盖矩阵已写入 ${path.relative(repoRoot, outputPath)}（${cases.length} 个靶场）`);
}

main();
