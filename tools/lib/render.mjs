/**
 * 首页靶场卡片与文档表格的统一渲染。
 *
 * 这样新增靶场时只需要写 case.json，不再需要手工改 index.html / README.md /
 * WRITEUPS.md 三处表格。
 */

const SITE_BASE = 'https://jsrei.github.io/jQuery-hook-goat';

function escapeHtml(text) {
    return String(text)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}

function stars(difficulty) {
    return '★'.repeat(Math.max(1, Math.min(3, Number(difficulty) || 1)));
}

function mdEscape(text) {
    // 表格单元格里不能有裸竖线
    return String(text || '').replaceAll('|', '\\|');
}

/**
 * 首页卡片区
 */
export function renderCaseGrid(sortedCases) {
    return sortedCases
        .map((manifest, index) => {
            const pad = String(index + 1).padStart(2, '0');
            const shortTitle = String(manifest.title || manifest.slug).replace(/靶场$/, '');
            // 卡片上只展示两个标签，避免撑高卡片；完整列表见靶场页面与 Writeup
            const skills = (manifest.skills || []).slice(0, 2).join(' · ');
            return `                <article class="case-tile">
                    <div class="case-tile-head">
                        <span class="case-tile-index">${pad}</span>
                        <span class="case-difficulty" title="难度 ${stars(manifest.difficulty)}">${stars(manifest.difficulty)}</span>
                    </div>
                    <h3>${escapeHtml(shortTitle)}</h3>
                    <p class="case-tile-skills"><i class="fas fa-tags"></i> ${escapeHtml(skills)}</p>
                    <p class="case-tile-summary">${escapeHtml(manifest.summary || '')}</p>
                    <div class="case-tile-actions">
                        <a href="${manifest.slug}/${manifest.slug}.html" class="gradient-btn small" target="_blank"><i class="fas fa-rocket"></i> 开始挑战</a>
                        <a href="${manifest.slug}/README.md" class="ghost-btn small" target="_blank">Writeup</a>
                    </div>
                </article>`;
        })
        .join('\n\n');
}

/**
 * README.md 的"当前可用靶场"表格（中文版）。
 * Writeup 列同时给出中英链接，方便读者在两个 README 之间跳转。
 */
export function renderReadmeTable(sortedCases) {
    return sortedCases
        .map(manifest => {
            const skills = (manifest.skills || []).join('、');
            const starsMd = '⭐️'.repeat(Math.max(1, Math.min(3, Number(manifest.difficulty) || 1)));
            const url = `${SITE_BASE}/${manifest.slug}/${manifest.slug}.html`;
            const links = manifest.i18n === false
                ? `[中文](${manifest.slug}/README.md)`
                : `[中文](${manifest.slug}/README.md) · [English](${manifest.slug}/README_en.md)`;
            return `| [${mdEscape(manifest.title)}](${url}) | ${starsMd} | ${mdEscape(manifest.goal || manifest.summary)} | ${mdEscape(skills)} | ${links} |`;
        })
        .join('\n');
}

/**
 * README_en.md 的"Available challenges"表格。
 * 英文标题/目标/技能点来自 tools/i18n/cases-en.json，缺省回退到中文。
 */
export function renderReadmeTableEn(sortedCases, enMap = {}) {
    return sortedCases
        .map(manifest => {
            const meta = enMap[manifest.slug] || {};
            const title = meta.title || manifest.title;
            const goal = meta.goal || manifest.goal || manifest.summary;
            const skills = (meta.skills || manifest.skills || []).join(', ');
            const starsMd = '⭐️'.repeat(Math.max(1, Math.min(3, Number(manifest.difficulty) || 1)));
            const url = `${SITE_BASE}/${manifest.slug}/${manifest.slug}.html`;
            const links = manifest.i18n === false
                ? `[English](${manifest.slug}/README.md)`
                : `[English](${manifest.slug}/README_en.md) · [中文](${manifest.slug}/README.md)`;
            return `| [${mdEscape(title)}](${url}) | ${starsMd} | ${mdEscape(goal)} | ${mdEscape(skills)} | ${links} |`;
        })
        .join('\n');
}

/**
 * WRITEUPS.md 的索引表格
 */
export function renderWriteupsTable(sortedCases) {
    return sortedCases
        .map(manifest => {
            const skills = (manifest.skills || []).join('、');
            const hasEnglish = manifest.i18n !== false;
            const links = hasEnglish
                ? `[中文](${manifest.slug}/README.md) · [English](${manifest.slug}/README_en.md)`
                : `[中文](${manifest.slug}/README.md)`;
            return `| ${mdEscape(manifest.title)} | ${stars(manifest.difficulty)} | ${mdEscape(skills)} | ${links} |`;
        })
        .join('\n');
}
