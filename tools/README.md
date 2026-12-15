# 靶场构建与验收工具

这个目录里的脚本负责四件事：

1. **构建**：把 `src/logic.js` 混淆后，混入大量无害干扰代码，渲染进 `<slug>.html`，并同步首页卡片与 README/WRITEUPS 的靶场表格；
2. **验收**：启动本地静态服务器，用真实 Chrome 加载页面，在页面脚本运行前注入官方 jQuery Hook 油猴脚本，按 `case.json` 驱动页面并断言请求参数与 hook 属性；
3. **Hook 探针**：用一份最小合成页面对 hook 脚本本身做行为断言，防止“hook 写错但靶场全绿”；
4. **索引导出**：生成 `cases.json`，让任意语言的外部驱动可以照着同一份数据做全量回归。

## 安装

```bash
cd tools
npm install
```

验收需要一个 Chrome/Chromium。脚本会自动查找 `CHROME_PATH`、`CHROME_EXTRA_DIRS` 环境变量，以及 Playwright / Puppeteer 的浏览器缓存。

## 常用命令

```bash
node build.mjs                 # 构建全部靶场，并同步首页 + README/WRITEUPS 表格
node build.mjs --check         # 只校验产物与源码一致（CI 用）
node build.mjs <slug>          # 只构建指定靶场（不动文档）

node verify.mjs                # 验收全部靶场
node verify.mjs --lint         # 先做 case.json 结构检查再验收
node verify.mjs --lint-only    # 只做结构检查，不需要 Chrome（CI 用）
node verify.mjs <slug>...      # 只验收指定靶场
node verify.mjs --json --report reports/verify-report.json   # 机器可读结果

node probe-hook.mjs            # 对注入的 hook 脚本做行为断言
node probe-hook.mjs other-hook.js   # 对比另一份 hook 实现

node export-index.mjs          # 生成 cases.json
node export-index.mjs --check  # 校验 cases.json 是否最新

node coverage-matrix.mjs       # 生成 docs/HOOK-COVERAGE.md
node coverage-matrix.mjs --check

node drive-all.mjs             # 外部驱动最小示例（只消费 cases.json）
```

npm 脚本别名：

```bash
npm run build / build:check
npm run verify / verify:json
npm run index / index:check
npm run coverage / coverage:check
npm run probe / drive
```

## case.json 结构

```jsonc
{
  "slug": "change-event-sign",
  "title": "下拉选项变更签名靶场",
  "order": 8,
  "difficulty": 1,
  "summary": "…",
  "goal": "…",
  "skills": ["change 事件", "…"],
  "verify": [
    {
      "description": "步骤说明，会出现在验收报告里",
      "actions": [ … ],
      "expectRequest": { … }
    }
  ],
  "mock": [ … ],              // 可选：本地 mock 接口
  "prerequisites": { "files": [ … ] }   // 可选：静态前置文件
}
```

### 动作（actions）

| 动作 | 说明 |
| --- | --- |
| `click` | 点击元素（可带 `options` 传给 Puppeteer） |
| `dblclick` | 双击 |
| `type` | 先聚焦再逐字符输入 |
| `fill` | 直接赋值并触发 input/change |
| `selectOption` | 选择下拉项 |
| `press` | 按键，可先聚焦某个 selector |
| `submit` | `requestSubmit()` 触发表单提交 |
| `trigger` | 用 jQuery `.trigger()` 主动触发事件，可传 `event` / `args` |
| `evaluate` | 在页面执行一段表达式 |
| `hover` / `mouseMove` | 移动鼠标到元素上 |
| `mouseDown` / `mouseUp` | 按下/松开鼠标，用于 mousedown、拖拽类靶场 |
| `wait` | 等待毫秒数 |

### 断言

| 断言 | 说明 |
| --- | --- |
| `expectRequest` | 捕获匹配请求；支持 `urlContains`、`urlRegex`、`bodyContains`、`bodyRegex`、`headerName`/`headerContains`，以及结构化 `query`（按参数名比对，不依赖顺序与编码） |
| `expectNoRequest` | 一段时间内不应出现匹配请求 |
| `expectRequestCount` | 匹配请求的数量约束（`exact` / `atMost` / `atLeast`） |
| `expectElementAttr` | 元素上出现指定前缀的 hook 属性，可选 `equals` 校验属性值 |
| `expectNoElementAttr` | 元素上没有指定前缀的 hook 属性（用于验证盲区） |
| `expectGlobal` | 全局变量存在且类型正确（配合 `$.ajaxSetup` 场景） |
| `expectEvaluate` | 执行表达式并比较结果，支持 `equals` / `ok` / `matches` |

## 自动化回归机制

### 机器可读结果

`node verify.mjs --json --report <path>` 会写出固定结构的报告：

```jsonc
{
  "generatedAt": "…",
  "baseUrl": "http://127.0.0.1:PORT",
  "hookFile": "hooks/jquery-hook-0.4.js",
  "cases": [
    {
      "slug": "…", "passed": true, "steps": 3, "passedSteps": 3,
      "durationMs": 1234, "failures": [], "results": [ … ], "consoleErrors": [ … ]
    }
  ],
  "summary": { "total": 17, "passed": 17, "failed": 0 }
}
```

CI 里直接 `jq '.summary' tools/reports/verify-report.json` 就能拿到通过率。

### cases.json 契约

`node export-index.mjs` 会导出仓库根目录的 `cases.json`，包含：

- 每个靶场的 `slug`、在线地址、页面路径、难度、技能点；
- **原样透出的 `steps`（动作 + 断言）**；
- `hookExpectation`：`marked` / `blind` / `none`，一眼看出该靶场属于“正常标记”还是“预期是盲区”（由 case.json 显式声明，lint 会校验取值）；
- `hook` 段：注入脚本路径、属性前缀、全局变量前缀。

外部 Python/Go/自研 CDP 驱动只需要：读 `cases.json` → 启动静态服务 → document-start 注入 `hook.file` → 照 `steps` 执行动作和断言。`drive-all.mjs` 是一份可运行的最小示例。

### Hook 探针

`probe-hook.mjs` 不依赖任何靶场，直接对 hook 行为做断言：

| 行为 | 预期 |
| --- | --- |
| `on('click', fn)` | 元素出现 `cc11001100-jquery-click-event-function` |
| `on('click.ns', fn)` | 属性名转义为 `click_dot_ns` |
| `on('click', sel, fn)` | 标记打在委托容器上 |
| 同一元素连续两次绑定 | 第二个属性带时间戳后缀 |
| `$.ajaxSetup({beforeSend})` | `cc11001100__ajaxSetup__1` 为对象且含 beforeSend |
| `on({click: fn})` | **盲区：不产生属性** |
| `.one('click', fn)` | **盲区：不产生属性** |
| 原生 `addEventListener` | **盲区：不产生属性** |
| 点击后各回调 | hook 不破坏原有绑定，全部照常执行 |

一旦上游 hook 升级改变行为，探针会先失败，而不是让靶场结论悄悄失真。

## 目录

```
tools/
├── build.mjs          # 构建入口
├── verify.mjs         # 验收 CLI
├── export-index.mjs   # 导出 cases.json
├── probe-hook.mjs     # hook 行为探针
├── drive-all.mjs      # 外部驱动最小示例
├── lib/
│   ├── cases.mjs      # 靶场扫描与 case.json 读取
│   ├── render.mjs     # 首页卡片 / 文档表格渲染
│   ├── lint.mjs       # case.json 结构检查
│   ├── prepare.mjs    # 静态前置文件（不支持执行命令）
│   ├── server.mjs     # 静态服务器 + mock 接口 + Chrome 查找
│   └── verify-core.mjs# 动作执行、断言、单 case 验收
├── hooks/
│   └── jquery-hook-0.4.js   # 验收时注入的官方脚本副本
└── reports/           # 验收报告输出（不提交）
```

`hooks/jquery-hook-0.4.js` 同步自 [JSREI/jQuery-hook](https://github.com/JSREI/jQuery-hook) 的 `main` 分支，用于确保验收和真实用户使用的 hook 行为一致。

## 安全边界

- `case.json` 会随 PR 进入 CI，因此**永远不允许** `case.json` 执行命令；运行时资源只支持 `prerequisites.files` 声明的静态内容。
- 验收时外部网络被主动阻断，未声明的接口返回 404，避免“请求其实失败了但断言仍匹配”的假阳性。
