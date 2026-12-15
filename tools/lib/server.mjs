import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import os from 'node:os';
import puppeteer from 'puppeteer-core';

/**
 * 本地静态服务器 + 可控的 mock 接口。
 *
 * 与旧版 verify.mjs 不同，未命中的请求不再一律返回 200：case.json 可以通过
 * `mock` 声明接口响应，未声明的路径返回 404，避免"请求其实失败了但断言仍匹配"
 * 这类假阳性。
 */
export const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.map': 'application/json; charset=utf-8',
};

function matchMock(mocks, method, pathname) {
    for (const mock of mocks) {
        if (mock.method && mock.method.toUpperCase() !== method) {
            continue;
        }
        const match = mock.path || mock.pathContains;
        if (!match) {
            continue;
        }
        if (mock.path === pathname || mock.pathContains && pathname.includes(mock.pathContains)) {
            return mock;
        }
    }
    return null;
}

export function startServer(repoRoot, mocks = []) {
    return new Promise(resolve => {
        const server = http.createServer((req, res) => {
            let pathname;
            try {
                pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
            } catch {
                res.writeHead(400);
                res.end('bad request');
                return;
            }

            // 先看 mock 接口，再回落到静态文件
            const mock = matchMock(mocks, req.method, pathname);
            if (mock) {
                const delay = Math.max(0, Number(mock.delay) || 0);
                const send = () => {
                    res.writeHead(mock.status || 200, {
                        'Content-Type': mock.contentType || 'application/json; charset=utf-8',
                        ...(mock.headers || {}),
                    });
                    const body = mock.body ?? mock.json ?? '';
                    res.end(typeof body === 'string' ? body : JSON.stringify(body));
                };
                if (delay > 0) {
                    setTimeout(send, delay);
                } else {
                    send();
                }
                return;
            }

            let filePath = path.join(repoRoot, pathname);
            if (!filePath.startsWith(repoRoot)) {
                res.writeHead(403);
                res.end('forbidden');
                return;
            }
            if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
                filePath = path.join(filePath, 'index.html');
            }
            if (!fs.existsSync(filePath)) {
                res.writeHead(404, {'Content-Type': 'text/plain; charset=utf-8'});
                res.end(`404 ${pathname}`);
                return;
            }
            const ext = path.extname(filePath).toLowerCase();
            res.writeHead(200, {'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store'});
            res.end(fs.readFileSync(filePath));
        });
        server.listen(0, '127.0.0.1', () => resolve(server));
    });
}

/**
 * 查找 Chrome：优先 CHROME_PATH，其次 Playwright / Puppeteer 缓存。
 * 也支持环境变量 CHROME_EXTRA_DIRS（冒号分隔）用于自定义位置。
 */
export function findChrome() {
    if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
        return process.env.CHROME_PATH;
    }
    const candidates = [];
    for (const extra of (process.env.CHROME_EXTRA_DIRS || '').split(':').filter(Boolean)) {
        candidates.push(extra);
    }
    const playwrightCache = path.join(os.homedir(), '.cache', 'ms-playwright');
    if (fs.existsSync(playwrightCache)) {
        for (const version of fs.readdirSync(playwrightCache).filter(name => name.startsWith('chromium-'))) {
            candidates.push(path.join(playwrightCache, version, 'chrome-linux64', 'chrome'));
            candidates.push(path.join(playwrightCache, version, 'chrome-linux', 'chrome'));
        }
    }
    const puppeteerCache = path.join(os.homedir(), '.cache', 'puppeteer');
    if (fs.existsSync(puppeteerCache)) {
        for (const kind of ['chrome', 'chrome-headless-shell']) {
            const kindDir = path.join(puppeteerCache, kind);
            if (!fs.existsSync(kindDir)) {
                continue;
            }
            for (const version of fs.readdirSync(kindDir)) {
                candidates.push(path.join(kindDir, version, 'chrome-linux64', 'chrome'));
                candidates.push(path.join(kindDir, version, 'chrome-linux', 'chrome'));
            }
        }
    }
    for (const candidate of candidates) {
        if (candidate && fs.existsSync(candidate)) {
            return candidate;
        }
    }
    throw new Error('找不到可用的 Chrome，请用 CHROME_PATH 环境变量指定');
}

export async function launchBrowser() {
    return puppeteer.launch({
        executablePath: findChrome(),
        headless: 'new',
        args: [
            '--no-sandbox',
            '--disable-dev-shm-usage',
            '--disable-gpu',
            '--disable-extensions',
            '--disable-background-networking',
            '--disable-component-update',
        ],
        protocolTimeout: 60000,
    });
}

/**
 * 阻断外部网络，只放行本地服务，保证验收可离线、可复现。
 */
export async function isolateNetwork(page, baseUrl, mocks = []) {
    await page.setRequestInterception(true);
    page.on('request', request => {
        const url = request.url();
        if (url.startsWith(baseUrl) || url.startsWith('data:') || url.startsWith('about:') || url.startsWith('blob:')) {
            request.continue();
            return;
        }
        const mock = matchMock(mocks, request.method(), url);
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
}
