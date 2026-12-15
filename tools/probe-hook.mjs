#!/usr/bin/env node
/**
 * Hook 探针：不是"验证靶场好不好玩"，而是验证"注入的 hook 脚本是否按预期工作"。
 *
 * 在百度面试题这类场景里，最怕的是 hook 脚本本身写错/版本对不上，导致
 * 所有靶场"看起来"都验证过了。这里用一份最小合成页面（不依赖任何靶场实现）
 * 直接对 hook 行为做断言：
 *
 *   on 常规绑定      -> 元素上出现 click 属性
 *   带命名空间绑定    -> 属性名转义成 click_dot_ns
 *   on(selector) 委托 -> 标记打在容器上
 *   连续两次同名绑定  -> 第二个属性带时间戳后缀
 *   $.ajaxSetup       -> 配置对象被挂到 cc11001100__ajaxSetup__1
 *   对象式 on({...})  -> 已知盲区：不产生属性
 *   .one 绑定         -> 已知盲区：不产生属性
 *   原生 addEventListener -> 已知盲区：不产生属性
 *   on('keydown blur', 同一 fn) -> 已知缺陷：只标记第一个事件
 *   $(document).on(...)         -> 已知盲区：无元素属性，只留全局变量
 *
 * 这样一旦上游 hook 升级改变了行为，探针会先报错，而不是让靶场结论失真。
 *
 * 用法：
 *   node probe-hook.mjs                     用 tools/hooks/jquery-hook-0.4.js
 *   node probe-hook.mjs ../other-hook.js    对比另一份 hook 实现
 */

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {startServer, launchBrowser} from './lib/server.mjs';

const toolsDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(toolsDir, '..');

const PROBE_HTML = `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8"><title>hook probe</title></head>
<body>
<div id="host">
  <button id="plain">plain</button>
  <button id="ns">ns</button>
  <button id="delegated">delegated</button>
  <button id="twice">twice</button>
  <button id="objectOn">objectOn</button>
  <button id="one">one</button>
  <button id="native">native</button>
  <button id="shared">shared</button>
</div>
<script src="/assets/libs/jquery-3.5.1.min.js"></script>
<script>
  // 全部在 ready 里绑定，与真实项目的时机一致
  $(function () {
    $('#plain').on('click', function () { window.__plain = true; });
    $('#ns').on('click.ns', function () { window.__ns = true; });
    $('#host').on('click', '#delegated', function () { window.__delegated = true; });
    $('#twice').on('click', function () { window.__twiceA = true; });
    $('#twice').on('click', function () { window.__twiceB = true; });
    $('#objectOn').on({ click: function () { window.__objectOn = true; } });
    $('#one').one('click', function () { window.__one = true; });
    // 同一回调绑定到两个事件：用于验证 hook 的缓存缺陷
    var sharedHandler = function () { window.__shared = true; };
    $('#shared').on('keydown blur', sharedHandler);
    // document 级监听：用于验证"非元素节点无法写属性"
    $(document).on('probe:custom', function () { window.__custom = true; });
    document.getElementById('native').addEventListener('click', function () { window.__native = true; });
    $.ajaxSetup({ beforeSend: function () { window.__ajaxSetup = true; } });
  });
</script>
</body></html>`;

function attrsOf(page, selector, prefix) {
    return page.evaluate(({selector, prefix}) => {
        const el = document.querySelector(selector);
        return [...el.attributes]
            .filter(attr => attr.name.startsWith(prefix))
            .map(attr => ({name: attr.name, value: attr.value}));
    }, {selector, prefix});
}

async function main() {
    // 第一个非选项参数即 hook 脚本路径；缺省用仓库内置副本
    const hookArg = process.argv.slice(2).find(arg => !arg.startsWith('-'));
    const hookFile = hookArg
        ? (path.isAbsolute(hookArg) ? hookArg : path.resolve(repoRoot, hookArg))
        : path.join(toolsDir, 'hooks', 'jquery-hook-0.4.js');

    if (!fs.existsSync(hookFile)) {
        throw new Error(`hook 脚本不存在: ${hookFile}`);
    }
    const hookSource = fs.readFileSync(hookFile, 'utf8');
    const prefix = 'cc11001100-jquery-';

    // 合成页面单独放一个目录，避免被当成靶场扫描到
    const probeRoot = path.join(toolsDir, 'probe');
    if (!fs.existsSync(probeRoot)) {
        fs.mkdirSync(probeRoot, {recursive: true});
    }
    fs.writeFileSync(path.join(probeRoot, 'probe.html'), PROBE_HTML);

    const server = await startServer(repoRoot, []);
    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    const browser = await launchBrowser();
    const page = await browser.newPage();
    await page.evaluateOnNewDocument(hookSource);

    const results = [];
    const failures = [];
    const check = (ok, message) => (ok ? results : failures).push(message);

    try {
        await page.goto(`${baseUrl}/tools/probe/probe.html`, {waitUntil: 'load'});
        await page.waitForFunction(() => document.readyState === 'complete');
        await new Promise(resolve => setTimeout(resolve, 200));

        // 1. 常规 on 绑定
        const plain = await attrsOf(page, '#plain', `${prefix}click-event-function`);
        check(plain.length > 0, `plain on('click') 产生属性: ${JSON.stringify(plain)}`);

        // 2. 命名空间
        const ns = await attrsOf(page, '#ns', `${prefix}click_dot_ns-event-function`);
        check(ns.length > 0, `命名空间 click.ns 转义为 click_dot_ns: ${JSON.stringify(ns)}`);

        // 3. 委托：标记在容器上
        const host = await attrsOf(page, '#host', `${prefix}click-event-function`);
        check(host.length > 0, `on(selector) 委托标记打在容器上: ${JSON.stringify(host)}`);

        // 4. 同一元素两次绑定：属性名冲突时带时间戳后缀
        const twice = await attrsOf(page, '#twice', `${prefix}click-event-function`);
        const stamped = twice.filter(item => /\d{10,}/.test(item.name));
        check(twice.length >= 2 && stamped.length >= 1, `两次绑定产生第二个带时间戳的属性: ${JSON.stringify(twice)}`);

        // 5. ajaxSetup 缓存到全局变量
        const setupType = await page.evaluate(() => typeof window['cc11001100__ajaxSetup__1']);
        const setupFn = await page.evaluate(() => typeof (window['cc11001100__ajaxSetup__1'] || {}).beforeSend);
        check(setupType === 'object' && setupFn === 'function', `ajaxSetup 挂到 cc11001100__ajaxSetup__1: ${setupType}, beforeSend=${setupFn}`);

        // 6. 已知盲区：对象式 on
        const objectOn = await attrsOf(page, '#objectOn', prefix);
        check(objectOn.length === 0, `已知盲区：on({...}) 不产生属性（当前 ${objectOn.length} 个）`);

        // 7. 已知盲区：one
        const one = await attrsOf(page, '#one', prefix);
        check(one.length === 0, `已知盲区：.one() 不产生属性（当前 ${one.length} 个）`);

        // 8. 已知盲区：原生 addEventListener
        const native = await attrsOf(page, '#native', prefix);
        check(native.length === 0, `已知盲区：addEventListener 不产生属性（当前 ${native.length} 个）`);

        // 9. 已知缺陷：同一回调绑定到多个事件时只标记第一个
        //    根因：storeToWindow 用 `in Map` 判断缓存，且用函数源码字符串作 key
        const sharedKeydown = await attrsOf(page, '#shared', `${prefix}keydown-event-function`);
        const sharedBlur = await attrsOf(page, '#shared', `${prefix}blur-event-function`);
        check(sharedKeydown.length === 1, `共用回调的第一个事件 keydown 被标记: ${JSON.stringify(sharedKeydown)}`);
        check(sharedBlur.length === 0, `已知缺陷：共用回调的第二个事件 blur 未被标记（当前 ${sharedBlur.length} 个）`);

        // 10. 已知盲区：$(document) 级监听不是元素节点，写不了属性
        //     hook 只把回调存进全局变量，事件名里的冒号被 safeSymbol 直接剥掉
        const htmlAttrs = await attrsOf(page, 'html', `${prefix}probe_submit-event-function`);
        const bodyAttrs = await attrsOf(page, 'body', `${prefix}probe_submit-event-function`);
        const customGlobal = await page.evaluate(() =>
            Object.keys(window).filter(k => k.startsWith('cc11001100__probe') && typeof window[k] === 'function'));
        check(htmlAttrs.length === 0 && bodyAttrs.length === 0,
            `已知盲区：document 级监听不产生元素属性（html ${htmlAttrs.length} 个 / body ${bodyAttrs.length} 个）`);
        check(customGlobal.length >= 1, `替代线索：回调仍被存进全局变量 ${customGlobal.join(', ') || '(无)'}`);

        // 9. 行为一致性：点击后各回调都真的执行了（hook 没有破坏原有绑定）
        await page.click('#plain');
        await page.click('#ns');
        await page.click('#delegated');
        await page.click('#twice');
        await page.click('#objectOn');
        await page.click('#one');
        await page.click('#native');
        const flags = await page.evaluate(() => ({
            plain: !!window.__plain, ns: !!window.__ns, delegated: !!window.__delegated,
            twiceA: !!window.__twiceA, twiceB: !!window.__twiceB,
            objectOn: !!window.__objectOn, one: !!window.__one, native: !!window.__native,
        }));
        const missed = Object.entries(flags).filter(([, value]) => !value).map(([key]) => key);
        check(missed.length === 0, `hook 注入后所有原始回调仍正常执行（缺失: ${missed.join(', ') || '无'}）`);
    } finally {
        await page.close();
        await browser.close();
        server.close();
    }

    console.log(`hook 探针: ${path.relative(repoRoot, hookFile)}`);
    results.forEach(line => console.log(`   ✓ ${line}`));
    failures.forEach(line => console.log(`   ✗ ${line}`));
    if (failures.length) {
        console.error(`\n探针失败 ${failures.length} 项`);
        process.exit(1);
    }
    console.log('\n探针全部通过');
}

main().catch(error => {
    console.error(error.stack || error.message);
    process.exit(1);
});
