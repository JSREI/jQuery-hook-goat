/**
 * 靶场清单与 case.json 读取。
 *
 * 约定：仓库根目录下任何包含 case.json 的目录都是一个靶场。
 * 这样外部脚本（Python / Go / 自研 CDP 驱动）只需要按这个约定扫描目录，
 * 不需要关心具体有哪些靶场。
 */

import fs from 'node:fs';
import path from 'node:path';

/**
 * 扫描仓库根目录下所有靶场目录
 * @returns {string[]} 按 slug 排序的靶场 slug 列表
 */
export function listCaseSlugs(repoRoot) {
    return fs.readdirSync(repoRoot, {withFileTypes: true})
        .filter(entry => entry.isDirectory())
        .filter(entry => fs.existsSync(path.join(repoRoot, entry.name, 'case.json')))
        .map(entry => entry.name)
        .sort();
}

/**
 * 读取并补全 case.json
 * @returns {object} 规范化后的 manifest
 */
export function loadCase(repoRoot, slug) {
    const file = path.join(repoRoot, slug, 'case.json');
    if (!fs.existsSync(file)) {
        throw new Error(`${slug}: case.json 不存在`);
    }
    const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
    const verify = manifest.verify || [];
    return {
        ...manifest,
        slug,
        title: manifest.title || slug,
        verify,
        /** 运行时额外要求，见 lib/prepare.mjs */
        prerequisites: manifest.prerequisites || {},
        casePath: path.relative(repoRoot, file),
        pagePath: `${slug}/${slug}.html`,
    };
}

/**
 * 读取所有靶场，供 build / verify / 外部脚本复用
 */
export function loadAllCases(repoRoot) {
    return listCaseSlugs(repoRoot).map(slug => loadCase(repoRoot, slug));
}

/**
 * 按 order、difficulty、slug 排序（首页与文档表格使用）
 */
export function sortCases(cases) {
    return cases.slice().sort((a, b) =>
        (a.order || 999) - (b.order || 999)
        || (a.difficulty || 1) - (b.difficulty || 1)
        || a.slug.localeCompare(b.slug));
}
