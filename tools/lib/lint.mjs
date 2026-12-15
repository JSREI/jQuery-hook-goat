/**
 * case.json 结构与验收质量检查（lint）。
 *
 * 目标：让"新增一个靶场"这件事有机器可校验的最低标准，避免出现
 * 没有断言、断言写错字段、页面文件缺失之类的低级问题。
 */

import fs from 'node:fs';
import path from 'node:path';
import {checkPrerequisites} from './prepare.mjs';

const REQUIRED_MANIFEST_FIELDS = ['slug', 'title', 'difficulty', 'summary', 'goal', 'skills', 'verify'];
const KNOWN_ACTIONS = new Set([
    'click', 'dblclick', 'type', 'fill', 'selectOption', 'press', 'submit', 'wait', 'trigger', 'evaluate',
    'hover', 'mouseMove', 'mouseDown', 'mouseUp',
]);
const ASSERTION_KEYS = [
    'expectRequest', 'expectNoRequest', 'expectRequestCount',
    'expectElementAttr', 'expectNoElementAttr', 'expectEvaluate', 'expectGlobal',
];

export function lintCase(repoRoot, manifest) {
    const problems = [];
    const warnings = [];
    const file = path.join(repoRoot, manifest.slug, 'case.json');

    for (const field of REQUIRED_MANIFEST_FIELDS) {
        if (manifest[field] === undefined || manifest[field] === null) {
            problems.push(`${manifest.slug}: case.json 缺少字段 ${field}`);
        }
    }

    if (!Array.isArray(manifest.skills) || manifest.skills.length === 0) {
        problems.push(`${manifest.slug}: skills 必须是非空数组`);
    }

    const difficulty = Number(manifest.difficulty);
    if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 3) {
        problems.push(`${manifest.slug}: difficulty 必须是 1~3 的整数`);
    }

    if (manifest.hookExpectation !== undefined
        && !['marked', 'blind', 'none'].includes(manifest.hookExpectation)) {
        problems.push(`${manifest.slug}: hookExpectation 只能是 marked / blind / none`);
    }

    if (!Array.isArray(manifest.verify) || manifest.verify.length === 0) {
        problems.push(`${manifest.slug}: verify 至少需要一个步骤`);
    } else {
        manifest.verify.forEach((step, index) => {
            const label = `${manifest.slug}#${index + 1}`;
            if (!step.description) {
                warnings.push(`${label}: 建议为步骤写 description，报告中更易读`);
            }
            if (!Array.isArray(step.actions)) {
                problems.push(`${label}: actions 必须是数组（可以是空数组）`);
            } else {
                for (const action of step.actions) {
                    if (!KNOWN_ACTIONS.has(action.type)) {
                        problems.push(`${label}: 未知动作类型 ${action.type}`);
                    }
                }
            }
            const assertions = ASSERTION_KEYS.filter(key => step[key] !== undefined);
            if (assertions.length === 0) {
                problems.push(`${label}: 没有任何断言（${ASSERTION_KEYS.join(' / ')}）`);
            }
        });
    }

    const pageFile = path.join(repoRoot, manifest.slug, `${manifest.slug}.html`);
    if (!fs.existsSync(pageFile)) {
        problems.push(`${manifest.slug}: 页面 ${manifest.slug}.html 不存在，请先运行 node build.mjs`);
    }

    problems.push(...checkPrerequisites(manifest));

    if (!fs.existsSync(path.join(repoRoot, manifest.slug, 'README.md'))) {
        warnings.push(`${manifest.slug}: 缺少 README.md（Writeup），首页卡片会指向 404`);
    }
    if (manifest.i18n !== false && !fs.existsSync(path.join(repoRoot, manifest.slug, 'README_en.md'))) {
        warnings.push(`${manifest.slug}: 缺少 README_en.md（英文 Writeup）`);
    }

    return {file: path.relative(repoRoot, file), problems, warnings};
}
