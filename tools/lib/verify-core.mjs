/**
 * 验收核心：动作执行 + 断言。
 *
 * 这里的所有能力都可以被 verify.mjs、probe 自检脚本、以及后续的
 * 外部（Python/Go）验收驱动复用：
 *  - case.json 的动作与断言都是纯数据，不依赖 Node 运行时；
 *  - 结果对象是 JSON 可序列化的，可直接写入报告。
 */

import fs from 'node:fs';
import path from 'node:path';

const sleep = ms => new Promise(resolve => setTimeout(resolve, Math.max(0, Number(ms) || 0)));

/**
 * 计算元素上一点在视口中的坐标。offset 缺省时取元素中心。
 */
async function elementPoint(page, selector, offset = {}) {
    const box = await page.evaluate(selector => {
        const el = document.querySelector(selector);
        if (!el) {
            return null;
        }
        const rect = el.getBoundingClientRect();
        return {x: rect.x, y: rect.y, width: rect.width, height: rect.height};
    }, selector);
    if (!box) {
        throw new Error(`找不到元素 ${selector}`);
    }
    return {
        x: box.x + (offset.x ?? box.width / 2),
        y: box.y + (offset.y ?? box.height / 2),
    };
}

/**
 * 切分动作：真实业务里常见的"按下-移动-松开"序列，
 * 单独暴露 mouseDown / mouseUp / hover 便于捕获 mousedown 这类触发点。
 */
async function runPointerAction(page, action) {
    const pointOffset = action.offset || {};
    switch (action.type) {
        case 'hover':
        case 'mouseMove': {
            const point = await elementPoint(page, action.selector, pointOffset);
            await page.mouse.move(point.x, point.y);
            break;
        }
        case 'mouseDown': {
            if (action.selector) {
                const point = await elementPoint(page, action.selector, pointOffset);
                await page.mouse.move(point.x, point.y);
            }
            await page.mouse.down({button: action.button || 'left'});
            break;
        }
        case 'mouseUp':
            await page.mouse.up({button: action.button || 'left'});
            break;
        default:
            throw new Error(`未知动作类型: ${action.type}`);
    }
}

// ---------------------------------------------------------------- 动作

export async function runActions(page, actions = []) {
    for (const action of actions) {
        switch (action.type) {
            case 'click':
                await page.waitForSelector(action.selector, {timeout: action.timeout || 10000});
                await page.click(action.selector, action.options || {});
                break;
            case 'dblclick':
                await page.waitForSelector(action.selector, {timeout: action.timeout || 10000});
                await page.click(action.selector, {clickCount: 2, delay: 60});
                break;
            case 'type':
                await page.waitForSelector(action.selector, {timeout: action.timeout || 10000});
                await page.click(action.selector);
                await page.type(action.selector, String(action.text ?? ''), {delay: action.delay ?? 10});
                break;
            case 'fill':
                await page.waitForSelector(action.selector, {timeout: action.timeout || 10000});
                await page.evaluate(({selector, value}) => {
                    const el = document.querySelector(selector);
                    if (!el) {
                        throw new Error(`找不到元素 ${selector}`);
                    }
                    el.value = value;
                    el.dispatchEvent(new Event('input', {bubbles: true}));
                    el.dispatchEvent(new Event('change', {bubbles: true}));
                }, {selector: action.selector, value: String(action.text ?? '')});
                break;
            case 'selectOption':
                await page.waitForSelector(action.selector, {timeout: action.timeout || 10000});
                await page.select(action.selector, String(action.value));
                break;
            case 'press':
                if (action.selector) {
                    await page.waitForSelector(action.selector, {timeout: action.timeout || 10000});
                    await page.focus(action.selector);
                }
                await page.keyboard.press(action.key || 'Enter');
                break;
            case 'submit':
                await page.waitForSelector(action.selector, {timeout: action.timeout || 10000});
                await page.evaluate(selector => {
                    const form = document.querySelector(selector);
                    if (form && form.requestSubmit) {
                        form.requestSubmit();
                    } else if (form) {
                        form.submit();
                    }
                }, action.selector);
                break;
            case 'wait':
                await sleep(action.ms ?? 100);
                break;
            case 'trigger':
                // 用 jQuery 主动触发事件，参数原样透传给 jQuery
                await page.evaluate(({selector, eventName, args}) => {
                    const jQuery = window.jQuery || window.$;
                    if (!jQuery) {
                        throw new Error('页面没有 jQuery');
                    }
                    jQuery(selector).trigger(eventName, args || []);
                }, {selector: action.selector, eventName: action.event || 'click', args: action.args || []});
                break;
            case 'evaluate':
                await page.evaluate(action.expression);
                break;
            case 'hover':
            case 'mouseMove':
            case 'mouseDown':
            case 'mouseUp':
                if (action.selector) {
                    await page.waitForSelector(action.selector, {timeout: action.timeout || 10000});
                }
                await runPointerAction(page, action);
                break;
            default:
                throw new Error(`未知动作类型: ${action.type}`);
        }
    }
}

// ---------------------------------------------------------------- 请求记录

export function attachRecorder(page) {
    const requests = [];
    const onRequest = request => {
        requests.push({
            url: request.url(),
            method: request.method(),
            body: request.postData() || '',
            headers: request.headers() || {},
        });
    };
    const onResponse = response => {
        const request = response.request();
        const record = requests.find(item => item.url === request.url() && item.method === request.method());
        if (record && !record.status) {
            record.status = response.status();
        }
    };
    const onFail = request => {
        const record = requests.find(item => item.url === request.url() && item.method === request.method());
        if (record && !record.failure) {
            record.failure = request.failure()?.errorText || 'failed';
        }
    };
    page.on('request', onRequest);
    page.on('response', onResponse);
    page.on('requestfailed', onFail);
    return {
        requests,
        detach() {
            page.off('request', onRequest);
            page.off('response', onResponse);
            page.off('requestfailed', onFail);
        },
    };
}

async function waitForRequest(requests, expect, timeoutMs) {
    const startedAt = Date.now();
    while (Date.now() - startedAt < timeoutMs) {
        const matched = requests.find(request => matchesRequest(request, expect));
        if (matched) {
            return matched;
        }
        await sleep(80);
    }
    return null;
}

function headerValue(record, name) {
    const entry = Object.entries(record.headers || {})
        .find(([key]) => key.toLowerCase() === String(name).toLowerCase());
    return entry ? String(entry[1]) : null;
}

export function matchesRequest(record, expect) {
    if (expect.method && record.method.toUpperCase() !== expect.method.toUpperCase()) {
        return false;
    }
    const decodedUrl = decodeURIComponent(record.url);
    const decodedBody = decodeURIComponent(record.body || '');
    if (expect.urlContains && !decodedUrl.includes(expect.urlContains)) {
        return false;
    }
    if (expect.urlRegex && !new RegExp(expect.urlRegex).test(decodedUrl)) {
        return false;
    }
    if (expect.urlNotContains && decodedUrl.includes(expect.urlNotContains)) {
        return false;
    }
    if (expect.bodyContains && !decodedBody.includes(expect.bodyContains)) {
        return false;
    }
    if (expect.bodyRegex && !new RegExp(expect.bodyRegex).test(decodedBody)) {
        return false;
    }
    if (expect.query) {
        // 结构化断言查询参数，不依赖参数顺序与编码方式
        let searchParams;
        try {
            searchParams = new URL(decodedUrl).searchParams;
        } catch {
            return false;
        }
        for (const [key, value] of Object.entries(expect.query)) {
            const actual = searchParams.get(key);
            if (actual === null) {
                return false;
            }
            if (value instanceof Object) {
                if (value.equals !== undefined && actual !== String(value.equals)) {
                    return false;
                }
                if (value.matches && !new RegExp(value.matches).test(actual)) {
                    return false;
                }
            } else if (actual !== String(value)) {
                return false;
            }
        }
    }
    if (expect.headerName) {
        const value = headerValue(record, expect.headerName);
        if (value === null || (expect.headerContains && !value.includes(expect.headerContains))) {
            return false;
        }
    }
    return true;
}

// ---------------------------------------------------------------- 断言

function fail(failures, message) {
    failures.push(message);
}

async function evalExpression(page, expression) {
    return page.evaluate(`(() => { return (${expression}); })()`);
}

/**
 * 执行一个验收步骤的断言，返回 {results, failures}
 */
export async function runAssertions({page, step, recorder, slug, index, baseUrl}) {
    const results = [];
    const failures = [];
    const label = `[${slug}#${index + 1}]`;

    if (step.expectRequest) {
        const matched = await waitForRequest(recorder.requests, step.expectRequest, step.waitRequestTimeout || 8000);
        if (!matched) {
            const expect = step.expectRequest;
            fail(failures, `${label} 未捕获到匹配请求: url 含 "${expect.urlContains || ''}"${expect.urlRegex ? ` / url 匹配 /${expect.urlRegex}/` : ''}${expect.bodyContains ? ` / body 含 "${expect.bodyContains}"` : ''}${expect.headerName ? ` / 头 ${expect.headerName} 含 "${expect.headerContains || ''}"` : ''}`);
            const seen = recorder.requests
                .filter(request => !request.url.includes('assets/'))
                .slice(-8)
                .map(request => `${request.method} ${request.url}${request.body ? ' body=' + request.body.slice(0, 200) : ''}`);
            fail(failures, `   最近请求: ${seen.join(' | ') || '(无)'}`);
        } else {
            results.push(`${label} 请求匹配成功: ${matched.method} ${matched.url}${matched.body ? ' body=' + matched.body.slice(0, 160) : ''}`);
        }
    }

    if (step.expectNoRequest) {
        await sleep(step.waitRequestTimeout || 300);
        const unexpected = recorder.requests.filter(request => matchesRequest(request, step.expectNoRequest));
        if (unexpected.length > 0) {
            fail(failures, `${label} 出现了本不该发出的请求: ${unexpected.map(request => request.url).join(', ')}`);
        } else {
            results.push(`${label} 符合预期：没有出现匹配的请求`);
        }
    }

    if (step.expectRequestCount) {
        await sleep(step.expectRequestCount.waitMs ?? (step.waitRequestTimeout || 500));
        const {match, atMost, atLeast, exact} = step.expectRequestCount;
        const count = recorder.requests.filter(request => matchesRequest(request, match || {})).length;
        const bounds = [];
        let ok = true;
        if (exact !== undefined && count !== exact) {
            ok = false;
            bounds.push(`= ${exact}`);
        }
        if (atMost !== undefined && count > atMost) {
            ok = false;
            bounds.push(`<= ${atMost}`);
        }
        if (atLeast !== undefined && count < atLeast) {
            ok = false;
            bounds.push(`>= ${atLeast}`);
        }
        if (ok) {
            results.push(`${label} 请求次数符合预期: ${count}`);
        } else {
            fail(failures, `${label} 请求次数不符合预期: 实际 ${count}，期望 ${bounds.join(' 且 ')}`);
        }
    }

    if (step.expectElementAttr) {
        const {selector, attrPrefix, equals} = step.expectElementAttr;
        const attrs = await page.evaluate(({selector, attrPrefix}) => {
            const el = document.querySelector(selector);
            if (!el) {
                return null;
            }
            return [...el.attributes]
                .filter(attr => attr.name.startsWith(attrPrefix))
                .map(attr => ({name: attr.name, value: attr.value}));
        }, {selector, attrPrefix});
        if (attrs === null) {
            fail(failures, `${label} 找不到元素 ${selector}`);
        } else if (attrs.length === 0) {
            fail(failures, `${label} 元素 ${selector} 上没有以 ${attrPrefix} 开头的属性（Hook 没有标记到）`);
        } else if (equals && !attrs.some(attr => attr.value === equals)) {
            fail(failures, `${label} 元素 ${selector} 上的 hook 属性值 ${JSON.stringify(attrs)} 不等于 ${equals}`);
        } else {
            results.push(`${label} Hook 标记正确: ${selector} -> ${attrs.map(item => item.name).join(', ')}`);
        }
    }

    if (step.expectNoElementAttr) {
        const {selector, attrPrefix} = step.expectNoElementAttr;
        const attrs = await page.evaluate(({selector, attrPrefix}) => {
            const el = document.querySelector(selector);
            if (!el) {
                return null;
            }
            return [...el.attributes].filter(attr => attr.name.startsWith(attrPrefix)).map(attr => attr.name);
        }, {selector, attrPrefix});
        if (attrs === null) {
            fail(failures, `${label} 找不到元素 ${selector}`);
        } else if (attrs.length > 0) {
            fail(failures, `${label} 元素 ${selector} 上意外出现了 Hook 标记: ${attrs.join(', ')}`);
        } else {
            results.push(`${label} 符合预期：${selector} 上没有 Hook 标记`);
        }
    }

    if (step.expectGlobal) {
        const {name, type} = step.expectGlobal;
        const actual = await page.evaluate(name => typeof window[name], name);
        if (actual !== type) {
            fail(failures, `${label} 全局变量 ${name} 类型为 ${actual}，期望 ${type}`);
        } else {
            results.push(`${label} 全局变量符合预期: ${name} is ${type}`);
        }
    }

    if (step.expectEvaluate) {
        const {expression, equals, ok, matches} = step.expectEvaluate;
        let actual;
        let error = null;
        try {
            actual = await evalExpression(page, expression);
        } catch (e) {
            error = e.message;
            fail(failures, `${label} 表达式执行失败: ${expression}: ${error}`);
        }
        if (error === null) {
            if (matches) {
                if (new RegExp(matches).test(String(actual))) {
                    results.push(`${label} 表达式断言通过: ${expression} => ${String(actual)}`);
                } else {
                    fail(failures, `${label} 表达式断言失败: ${expression} => ${String(actual)}，期望匹配 /${matches}/`);
                }
            } else if (ok !== undefined) {
                if (Boolean(actual) === Boolean(ok)) {
                    results.push(`${label} 表达式断言通过: ${expression} => ${String(actual)}`);
                } else {
                    fail(failures, `${label} 表达式断言失败: ${expression} => ${String(actual)}，期望 ${ok}`);
                }
            } else if (actual === equals) {
                results.push(`${label} 表达式断言通过: ${expression} => ${String(actual)}`);
            } else {
                fail(failures, `${label} 表达式断言失败: ${expression} => ${String(actual)}，期望 ${String(equals)}`);
            }
        }
    }

    return {results, failures};
}

// ---------------------------------------------------------------- 单 case 验收

function hookScriptPath(toolsDir, hookFile) {
    const candidate = path.resolve(toolsDir, hookFile || path.join('hooks', 'jquery-hook-0.4.js'));
    if (!fs.existsSync(candidate)) {
        throw new Error(`hook 脚本不存在: ${candidate}`);
    }
    return candidate;
}

/**
 * 验收一个靶场。
 *
 * @param {object} options
 * @param {import('puppeteer-core').Browser} options.browser
 * @param {string} options.baseUrl
 * @param {string} options.repoRoot
 * @param {string} options.toolsDir
 * @param {object} options.manifest loadCase() 的返回值
 * @param {string} [options.hookFile] 覆盖 hook 脚本路径（用于对比旧版本 hook 的盲区）
 * @returns {Promise<object>} 可序列化的结果
 */
export async function verifyCase({browser, baseUrl, repoRoot, toolsDir, manifest, hookFile}) {
    const pageUrl = `${baseUrl}/${manifest.slug}/${manifest.slug}.html`;
    const page = await browser.newPage();
    const startedAt = Date.now();
    const failures = [];
    const results = [];
    let consoleErrors = [];
    let totalSteps = 0;
    let passedSteps = 0;

    try {
        // 页面脚本执行前注入 hook，模拟油猴 document-start 的真实时机
        await page.evaluateOnNewDocument(fs.readFileSync(hookScriptPath(toolsDir, hookFile), 'utf8'));

        // 网络隔离：只放行本地服务 + case.json 声明的 mock 接口
        await page.setRequestInterception(true);
        page.on('request', request => {
            const url = request.url();
            if (url.startsWith(baseUrl) || url.startsWith('data:') || url.startsWith('about:') || url.startsWith('blob:')) {
                request.continue();
                return;
            }
            const mock = (manifest.mock || []).find(item => {
                if (item.method && item.method.toUpperCase() !== request.method()) {
                    return false;
                }
                return item.path === url || (item.pathContains && url.includes(item.pathContains));
            });
            if (mock) {
                const body = mock.body ?? mock.json ?? '';
                request.respond({
                    status: mock.status || 200,
                    contentType: mock.contentType || 'application/json; charset=utf-8',
                    headers: mock.headers || {},
                    body: typeof body === 'string' ? body : JSON.stringify(body),
                });
                return;
            }
            request.abort();
        });

        page.on('pageerror', error => consoleErrors.push(`pageerror: ${error.message}`));
        page.on('console', message => {
            if (message.type() === 'error') {
                const text = message.text();
                // 外部资源被主动阻断产生的噪音不计入错误
                if (!/Failed to load resource|net::ERR_|blocked/i.test(text)) {
                    consoleErrors.push(`console: ${text.slice(0, 300)}`);
                }
            }
        });

        for (const [index, step] of manifest.verify.entries()) {
            totalSteps += 1;
            const recorder = attachRecorder(page);
            const before = failures.length;
            try {
                await page.goto(pageUrl, {waitUntil: 'load', timeout: 30000});
                await page.waitForFunction(() => document.readyState === 'complete', {timeout: 30000});
                await sleep(step.settle ?? 120);

                await runActions(page, step.actions || []);
                const outcome = await runAssertions({page, step, recorder, slug: manifest.slug, index, baseUrl});
                results.push(...outcome.results);
                failures.push(...outcome.failures);
            } catch (e) {
                failures.push(`[${manifest.slug}#${index + 1}] 执行失败: ${e.message}`);
            } finally {
                recorder.detach();
            }
            if (failures.length === before) {
                passedSteps += 1;
            }
        }
    } catch (e) {
        failures.push(`[${manifest.slug}] 初始化失败: ${e.message}`);
    } finally {
        await page.close();
    }

    return {
        slug: manifest.slug,
        title: manifest.title,
        difficulty: manifest.difficulty,
        hookFile: hookFile || path.join('hooks', 'jquery-hook-0.4.js'),
        passed: failures.length === 0,
        steps: totalSteps,
        passedSteps,
        durationMs: Date.now() - startedAt,
        failures,
        results,
        consoleErrors,
    };
}
