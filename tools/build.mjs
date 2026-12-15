#!/usr/bin/env node
/**
 * 靶场构建脚本。
 *
 * 每个靶场目录的结构：
 *
 *   <slug>/
 *     case.json          # 元信息 + 验证动作（+ 可选 mock 接口/前置文件）
 *     src/
 *       <slug>.tpl.html  # 页面模板，含 {{LOGIC_BEFORE}} / {{LOGIC}} / {{LOGIC_AFTER}} 占位符
 *       logic.js         # 真实业务逻辑（构建时会被混淆）
 *     <slug>.html        # 构建产物（提交到仓库，GitHub Pages 直接使用）
 *
 * 构建时：
 *  1. 用固定种子把真实逻辑字符串字面值转成 String.fromCodePoint、重命名变量；
 *  2. 生成大量可安全执行的干扰代码，真实逻辑被夹在中间；
 *  3. 渲染模板并写出最终 HTML；
 *  4. 同步 index.html 卡片区、README.md / WRITEUPS.md 的靶场表格。
 *
 * 用法：
 *   node build.mjs              构建全部靶场并同步文档
 *   node build.mjs --check      只检查产物是否与源码一致（CI 用，不写文件）
 *   node build.mjs --no-docs    构建但不更新首页/文档表格
 *   node build.mjs <slug>...    只构建指定靶场（不更新文档）
 */

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {obfuscate} from './obfuscate.mjs';
import {generateNoise} from './noise.mjs';
import {listCaseSlugs, loadCase, loadAllCases, sortCases} from './lib/cases.mjs';
import {checkPrerequisites} from './lib/prepare.mjs';
import {renderCaseGrid, renderReadmeTable, renderReadmeTableEn, renderWriteupsTable} from './lib/render.mjs';

const toolsDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(toolsDir, '..');

function splitNoise(noise) {
    // 按空行切块，约 55% 放在真实逻辑之前，45% 放在之后
    const blocks = noise.split('\n\n').filter(Boolean);
    const splitIndex = Math.floor(blocks.length * 0.55);
    return {
        before: blocks.slice(0, splitIndex).join('\n\n'),
        after: blocks.slice(splitIndex).join('\n\n'),
    };
}

/**
 * 控制文件大小：GitHub Pages 单文件过大虽然不算问题，但仓库里每个靶场
 * 都塞几十万字符的干扰代码会让 clone 变得很重，因此按档位裁剪：
 *  0 / 未设置 -> 不加干扰代码
 *  1 -> 约 300 块
 *  2 -> 约 550 块
 *  3 -> 约 800 块
 */
function noiseBlockCount(difficulty) {
    switch (Number(difficulty)) {
        case 1:
            return 300;
        case 2:
            return 550;
        case 3:
            return 800;
        default:
            return 0;
    }
}

function buildCase(caseInfo) {
    const {manifest, slug, templatePath, logicPath, outputPath} = caseInfo;
    const template = fs.readFileSync(templatePath, 'utf8');
    const logicSource = fs.readFileSync(logicPath, 'utf8').trim();

    const obfuscatedLogic = obfuscate(logicSource, slug);
    const noise = splitNoise(generateNoise(slug, noiseBlockCount(manifest.difficulty)));

    const html = template
        .replaceAll('{{CASE_SLUG}}', slug)
        .replaceAll('{{CASE_TITLE}}', manifest.title || slug)
        .replaceAll('{{LOGIC_BEFORE}}', noise.before)
        .replaceAll('{{LOGIC}}', obfuscatedLogic)
        .replaceAll('{{LOGIC_AFTER}}', noise.after);

    return {html, logicLines: obfuscatedLogic.split('\n').length, outputPath};
}

function replaceBetween(content, startMarker, endMarker, body) {
    const start = content.indexOf(startMarker);
    const end = content.indexOf(endMarker);
    if (start === -1 || end === -1) {
        return null;
    }
    return content.substring(0, start + startMarker.length)
        + '\n' + body + '\n'
        + content.substring(end);
}

/**
 * 文档表格的标记：表格内容由 build 生成，位于标记之间。
 * README.md / WRITEUPS.md 里已有的表格会被整体替换。
 */
function updateDoc(filePath, replace) {
    if (!fs.existsSync(filePath)) {
        return false;
    }
    const content = fs.readFileSync(filePath, 'utf8');
    const next = replace(content);
    if (next === null) {
        console.warn(`[build] ${path.relative(repoRoot, filePath)} 缺少表格标记，跳过`);
        return false;
    }
    if (next !== content) {
        fs.writeFileSync(filePath, next);
        return true;
    }
    return false;
}

function formatDocTable(header, rows) {
    return `${header}\n${rows}`;
}

function updateDocs(sortedCases) {
    const indexPath = path.join(repoRoot, 'index.html');
    if (fs.existsSync(indexPath) && contentHasMarkers(indexPath)) {
        const written = updateDoc(indexPath, content => replaceBetween(
            content, '<!-- CASE_GRID_START -->', '<!-- CASE_GRID_END -->', renderCaseGrid(sortedCases),
        ));
        console.log(written
            ? `[build] index.html 靶场卡片已更新（${sortedCases.length} 个靶场）`
            : '[build] index.html 卡片已是最新');
    }

    const readmePath = path.join(repoRoot, 'README.md');
    if (updateDoc(readmePath, content => replaceBetween(
        content,
        '<!-- CASE_TABLE_START -->',
        '<!-- CASE_TABLE_END -->',
        formatDocTable('| 靶场名称 | 难度 | 目标 | 技能点 | Writeup |\n| --- | --- | --- | --- | --- |', renderReadmeTable(sortedCases)),
    ))) {
        console.log('[build] README.md 靶场表格已更新');
    }

    // 英文 README 同样由 build 维护，标题/目标/技能点取自 tools/i18n/cases-en.json
    const readmeEnPath = path.join(repoRoot, 'README_en.md');
    if (fs.existsSync(readmeEnPath)) {
        const enMapPath = path.join(toolsDir, 'i18n', 'cases-en.json');
        const enMap = fs.existsSync(enMapPath) ? JSON.parse(fs.readFileSync(enMapPath, 'utf8')) : {};
        if (updateDoc(readmeEnPath, content => replaceBetween(
            content,
            '<!-- CASE_TABLE_START -->',
            '<!-- CASE_TABLE_END -->',
            formatDocTable('| Challenge | Difficulty | Goal | Skills | Writeup |\n| --- | --- | --- | --- | --- |', renderReadmeTableEn(sortedCases, enMap)),
        ))) {
            console.log('[build] README_en.md challenge table updated');
        }
    }

    const writeupsPath = path.join(repoRoot, 'WRITEUPS.md');
    if (updateDoc(writeupsPath, content => replaceBetween(
        content,
        '<!-- CASE_TABLE_START -->',
        '<!-- CASE_TABLE_END -->',
        formatDocTable('| 靶场 | 难度 | 核心考点 | Writeup |\n| --- | --- | --- | --- |', renderWriteupsTable(sortedCases)),
    ))) {
        console.log('[build] WRITEUPS.md 靶场表格已更新');
    }
}

function contentHasMarkers(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    return content.includes('<!-- CASE_GRID_START -->') && content.includes('<!-- CASE_GRID_END -->');
}

function main() {
    const args = process.argv.slice(2);
    const checkMode = args.includes('--check');
    const noDocs = args.includes('--no-docs');
    const only = args.filter(arg => !arg.startsWith('--'));

    const allCases = loadAllCases(repoRoot).sort((a, b) => a.slug.localeCompare(b.slug));
    if (allCases.length === 0) {
        console.log('没有找到任何包含 case.json 的靶场目录');
        return;
    }

    const sortedCases = sortCases(allCases);
    let failures = 0;
    let stale = 0;

    for (const manifest of allCases) {
        const caseDir = path.join(repoRoot, manifest.slug);
        const templatePath = path.join(caseDir, 'src', `${manifest.slug}.tpl.html`);
        const logicPath = path.join(caseDir, 'src', 'logic.js');
        const buildable = fs.existsSync(templatePath) && fs.existsSync(logicPath);
        const outputPath = path.join(caseDir, `${manifest.slug}.html`);

        for (const problem of checkPrerequisites(manifest)) {
            console.error(`[build] lint ${problem}`);
            failures += 1;
        }

        if (only.length > 0 && !only.includes(manifest.slug)) {
            continue;
        }
        if (!buildable) {
            if (!fs.existsSync(outputPath)) {
                console.error(`[build] ${manifest.slug} 既没有 src/ 模板也没有产物 HTML`);
                failures += 1;
            } else {
                console.log(`[build] ${manifest.slug.padEnd(24)} -> 保留手写 HTML（无 src/ 模板）`);
            }
            continue;
        }

        try {
            const {html, logicLines} = buildCase({manifest, slug: manifest.slug, templatePath, logicPath, outputPath});
            if (checkMode) {
                const current = fs.existsSync(outputPath) ? fs.readFileSync(outputPath, 'utf8') : null;
                if (current !== html) {
                    console.error(`[build] ${manifest.slug} 产物与源码不一致，请运行 node tools/build.mjs 并提交生成的 HTML`);
                    stale += 1;
                } else {
                    console.log(`[build] ${manifest.slug.padEnd(24)} -> 产物已是最新（${logicLines} 行逻辑）`);
                }
            } else {
                fs.writeFileSync(outputPath, html);
                console.log(`[build] ${manifest.slug.padEnd(24)} -> ${path.relative(repoRoot, outputPath)} (${html.split('\n').length} 行, 逻辑 ${logicLines} 行)`);
            }
        } catch (e) {
            console.error(`[build] ${manifest.slug} 构建失败: ${e.message}`);
            failures += 1;
        }
    }

    // 不带参数全量构建时同步首页与文档表格；--check 模式只校验产物
    if (only.length === 0 && !checkMode && !noDocs && failures === 0) {
        updateDocs(sortedCases);
    }

    if (failures > 0 || stale > 0) {
        process.exit(1);
    }
}

main();
