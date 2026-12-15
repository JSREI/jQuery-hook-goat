简体中文 | [English](README_en.md)

# jQuery Hook 靶场 🎯

> 专为JavaScript逆向工程爱好者打造的jQuery Hook实战演练平台

## ✨ 项目介绍

jQuery Hook 靶场是一个专注于JavaScript逆向工程学习的开源项目，提供了一系列基于jQuery的加密场景，帮助逆向工程爱好者和安全研究人员提升实战技能。

## 🌟 核心特色

- 🚀 **真实场景模拟** - 还原各类基于jQuery的典型加密场景
- 🔍 **动态Hook调试** - 支持实时函数调用追踪与参数监控
- 📚 **渐进式学习** - 从基础参数加密到复杂逻辑逆向的完整学习路径
- 🛠️ **开箱即用** - 零配置启动，浏览器直接访问即可开始练习
- 🤖 **自动化回归** - 每个靶场自带可机读的动作/断言，任意语言都能全量回归（见 [cases.json](cases.json)）

## 🚀 在线体验

本站通过 GitHub Pages 部署：[https://jsrei.github.io/jQuery-hook-goat/](https://jsrei.github.io/jQuery-hook-goat/)

## 🎯 靶场列表

### 当前可用靶场

<!-- CASE_TABLE_START -->
| 靶场名称 | 难度 | 目标 | 技能点 | Writeup |
| --- | --- | --- | --- | --- |
| [表单提交加密参数靶场](https://jsrei.github.io/jQuery-hook-goat/form-submit-sign/form-submit-sign.html) | ⭐️ | 还原 sign 参数的生成逻辑 | jQuery 事件定位、隐藏参数、动态 Hook | [中文](form-submit-sign/README.md) · [English](form-submit-sign/README_en.md) |
| [键盘快捷键登录靶场](https://jsrei.github.io/jQuery-hook-goat/keyboard-shortcut/keyboard-shortcut.html) | ⭐️ | 找出在密码框按回车后发送的 digest 参数的计算方式 | keydown 事件、非 click 触发点、事件属性排查 | [中文](keyboard-shortcut/README.md) · [English](keyboard-shortcut/README_en.md) |
| [委托事件签名靶场](https://jsrei.github.io/jQuery-hook-goat/delegated-event/delegated-event.html) | ⭐️⭐️ | 找出列表项点击后 token 参数的加密逻辑 | 事件委托、delegate、on(selector)、父容器排查 | [中文](delegated-event/README.md) · [English](delegated-event/README_en.md) |
| [命名空间事件签名靶场](https://jsrei.github.io/jQuery-hook-goat/namespaced-event/namespaced-event.html) | ⭐️⭐️ | 还原 account 参数的签名算法，并解释为什么同一元素上有两个 click 事件属性 | 事件命名空间、event.namespace、多事件共存 | [中文](namespaced-event/README.md) · [English](namespaced-event/README_en.md) |
| [Ajax 全局签名靶场](https://jsrei.github.io/jQuery-hook-goat/ajax-signature/ajax-signature.html) | ⭐️⭐️⭐️ | 还原 X-Sign 请求头的生成算法 | $.ajaxSetup、beforeSend、请求头签名 | [中文](ajax-signature/README.md) · [English](ajax-signature/README_en.md) |
| [对象式绑定盲区靶场](https://jsrei.github.io/jQuery-hook-goat/object-form-event/object-form-event.html) | ⭐️⭐️⭐️ | 在 hook 没有直接标记的情况下，仍然找到签名参数的计算位置 | on 对象式绑定、Hook 盲区、$.fn.one、断点与源码搜索 | [中文](object-form-event/README.md) · [English](object-form-event/README_en.md) |
| [响应解密靶场](https://jsrei.github.io/jQuery-hook-goat/aes-decrypt/aes-decrypt.html) | ⭐️⭐️ | 还原解密算法、密钥与 IV，并解出 10 月 1 日那一行的金额 | ajax success 回调、AES-CBC 解密、密钥/IV 定位 | [中文](aes-decrypt/README.md) · [English](aes-decrypt/README_en.md) |
| [下拉选项变更签名靶场](https://jsrei.github.io/jQuery-hook-goat/change-event-sign/change-event-sign.html) | ⭐️ | 还原 tok 的生成逻辑（注意它混入了调拨数量） | change 事件、表单控件事件、干扰事件排除 | [中文](change-event-sign/README.md) · [English](change-event-sign/README_en.md) |
| [输入框实时签名靶场](https://jsrei.github.io/jQuery-hook-goat/input-value-sign/input-value-sign.html) | ⭐️ | 还原 fp 的计算方式，并说明它为什么依赖密码框的值 | input 事件、实时预检、取相邻输入框的值 | [中文](input-value-sign/README.md) · [English](input-value-sign/README_en.md) |
| [拖拽排序签名靶场](https://jsrei.github.io/jQuery-hook-goat/mousedown-drag-sign/mousedown-drag-sign.html) | ⭐️⭐️ | 还原 dragTok 的生成逻辑，并说明鼠标坐标如何参与计算 | mousedown 事件、事件对象取值、委托 click 干扰项 | [中文](mousedown-drag-sign/README.md) · [English](mousedown-drag-sign/README_en.md) |
| [双击二次确认靶场](https://jsrei.github.io/jQuery-hook-goat/dblclick-verify/dblclick-verify.html) | ⭐️ | 还原 conf 的算法，并指出为什么单击没有请求 | dblclick 事件、click 误导项、简写方法 Hook | [中文](dblclick-verify/README.md) · [English](dblclick-verify/README_en.md) |
| [原生监听混用盲区靶场](https://jsrei.github.io/jQuery-hook-goat/native-listener-sign/native-listener-sign.html) | ⭐️⭐️ | 在 jQuery Hook 指错方向的情况下，找到 sig 的真正来源 | addEventListener 原生监听、Hook 覆盖范围、事件监听面板 / XHR 断点 | [中文](native-listener-sign/README.md) · [English](native-listener-sign/README_en.md) |
| [批量勾选汇总签名靶场](https://jsrei.github.io/jQuery-hook-goat/each-collect-sign/each-collect-sign.html) | ⭐️⭐️ | 还原汇总串的拼装规则和 sum 的算法 | each 遍历、数据流追踪、:checked 选择器 | [中文](each-collect-sign/README.md) · [English](each-collect-sign/README_en.md) |
| [全局 Ajax 数据签名靶场](https://jsrei.github.io/jQuery-hook-goat/global-ajax-sign/global-ajax-sign.html) | ⭐️⭐️⭐️ | 找出 sign 的注入位置与计算算法 | $.ajaxPrefilter、全局请求拦截、调用栈定位 | [中文](global-ajax-sign/README.md) · [English](global-ajax-sign/README_en.md) |
| [链式触发签名靶场](https://jsrei.github.io/jQuery-hook-goat/trigger-chain-sign/trigger-chain-sign.html) | ⭐️⭐️ | 还原 chain 的生成逻辑，并说明请求实际由哪个按钮发起 | trigger 主动触发、隐藏按钮、回调链追踪 | [中文](trigger-chain-sign/README.md) · [English](trigger-chain-sign/README_en.md) |
| [委托提交签名靶场](https://jsrei.github.io/jQuery-hook-goat/submit-delegate-sign/submit-delegate-sign.html) | ⭐️⭐️ | 还原 sign 的生成逻辑，并解释为什么表单上没有事件属性 | submit 委托、动态表单、容器级 Hook | [中文](submit-delegate-sign/README.md) · [English](submit-delegate-sign/README_en.md) |
| [一次性令牌靶场](https://jsrei.github.io/jQuery-hook-goat/one-time-token/one-time-token.html) | ⭐️⭐️ | 找到 ott 的生成逻辑，并解释为什么第二次点击没有请求 | one 一次性绑定、off 解绑、Hook 盲区 | [中文](one-time-token/README.md) · [English](one-time-token/README_en.md) |
| [防抖搜索签名靶场](https://jsrei.github.io/jQuery-hook-goat/keyup-debounce-sign/keyup-debounce-sign.html) | ⭐️⭐️ | 还原 q 的生成逻辑，并说明防抖对调试的影响 | keyup 事件、防抖 debounce、定时器断点 | [中文](keyup-debounce-sign/README.md) · [English](keyup-debounce-sign/README_en.md) |
| [多事件共用盲区靶场](https://jsrei.github.io/jQuery-hook-goat/multi-space-event/multi-space-event.html) | ⭐️⭐️⭐️ | 在 blur 分支被 Hook 漏掉的情况下，仍然还原 code 的算法 | 空格分隔多事件、同一回调复用、Hook 0.4 缓存缺陷 | [中文](multi-space-event/README.md) · [English](multi-space-event/README_en.md) |
| [右键菜单签名靶场](https://jsrei.github.io/jQuery-hook-goat/contextmenu-sign/contextmenu-sign.html) | ⭐️⭐️ | 还原 ctx 的算法，并说明为什么左键没有请求 | contextmenu 事件、右键触发、preventDefault 干扰 | [中文](contextmenu-sign/README.md) · [English](contextmenu-sign/README_en.md) |
| [失焦自动校验靶场](https://jsrei.github.io/jQuery-hook-goat/blur-auto-validate/blur-auto-validate.html) | ⭐️ | 还原 h 的算法，并说明如何触发失焦 | blur 失焦事件、无按钮交互、多元素同事件干扰 | [中文](blur-auto-validate/README.md) · [English](blur-auto-validate/README_en.md) |
| [JSON 请求体签名靶场](https://jsrei.github.io/jQuery-hook-goat/json-body-sign/json-body-sign.html) | ⭐️⭐️ | 还原 sign 与 JSON 序列化字符串的精确对应关系 | JSON 请求体、contentType、序列化顺序 | [中文](json-body-sign/README.md) · [English](json-body-sign/README_en.md) |
| [悬停预览签名靶场](https://jsrei.github.io/jQuery-hook-goat/hover-preview-sign/hover-preview-sign.html) | ⭐️ | 还原 pv 的算法，并说明如何用非点击方式触发 | mouseenter 悬停、无点击触发、鼠标位置 | [中文](hover-preview-sign/README.md) · [English](hover-preview-sign/README_en.md) |
| [自定义事件签名靶场](https://jsrei.github.io/jQuery-hook-goat/custom-event-sign/custom-event-sign.html) | ⭐️⭐️⭐️ | 还原 sig 的算法，并说明 document 级监听为什么在元素上看不到 | 自定义事件、document 级监听盲区、全局变量排查 | [中文](custom-event-sign/README.md) · [English](custom-event-sign/README_en.md) |
<!-- CASE_TABLE_END -->

难度从 ⭐️ 到 ⭐️⭐️⭐️ 循序渐进，建议按顺序练习。其中标为“盲区”的靶场故意暴露 Hook 0.4 的覆盖缺陷（`on({...})`、`.one()`、原生监听、共用回调），需要换用断点/全局搜索兜底。完整学习路径见 [WRITEUPS.md](WRITEUPS.md)。

## 🚀 使用指南

### 在线访问

直接访问 [jQuery Hook 靶场](https://jsrei.github.io/jQuery-hook-goat/) 开始练习

### 本地运行

```bash
# 克隆仓库
git clone https://github.com/JSREI/jQuery-hook-goat.git

# 进入项目目录
cd jQuery-hook-goat

# 使用任意静态服务器启动（例如Python）
python3 -m http.server 8000
```

访问 `http://localhost:8000` 即可开始练习

## 🛠️ 项目结构

```
jQuery-hook-goat/
├── index.html                    # 首页（靶场卡片由构建脚本自动生成）
├── WRITEUPS.md                   # 全部 Writeup 索引
├── cases.json                    # 机器可读靶场索引（外部回归驱动消费）
├── assets/
│   ├── css/case.css              # 靶场公共样式
│   └── libs/                     # 本地 jQuery / CryptoJS（离线可用）
├── tools/                        # 构建与验收工具（Node.js）
│   ├── build.mjs                 # 混淆 + 混入干扰代码 + 生成页面/首页/文档表格
│   ├── verify.mjs                # 真实浏览器 + 官方 hook 的自动化验收
│   ├── probe-hook.mjs            # 对 hook 脚本本身做行为断言
│   ├── export-index.mjs          # 导出 cases.json
│   ├── drive-all.mjs             # 外部驱动最小示例
│   └── hooks/                    # 验收时注入的官方 jQuery Hook 脚本
├── form-submit-sign/             # 老靶场：手写 HTML + 图文 Writeup
├── <slug>/                       # 新靶场：统一结构
│   ├── case.json                 # 元信息 + 验收动作
│   ├── src/<slug>.tpl.html       # 页面模板
│   ├── src/logic.js              # 真实加密逻辑（构建时混淆）
│   ├── README.md / README_en.md  # Writeup
│   └── <slug>.html               # 构建产物（提交到仓库，Pages 直接使用）
└── README.md
```

## 🔧 开发指南

### 添加新靶场

新靶场采用"源码 + 构建产物"的结构，**不需要手写几万行干扰代码**：

1. 复制任意一个靶场目录（如 `change-event-sign/`）作为模板；
2. 修改 `case.json`：`slug`、`title`、`difficulty`、`summary`、`goal`、`skills`、`verify`；
3. 编写 `src/logic.js`（真实加密逻辑）和 `src/<slug>.tpl.html`（页面模板）；
4. 在 `case.json` 里补上验收动作与断言（点击什么、期望请求/属性是什么）；
5. 运行构建与验收：

```bash
cd tools
npm install          # 首次
node build.mjs       # 混淆逻辑、混入干扰代码、生成页面/首页/文档表格
node verify.mjs --lint   # 结构检查 + 真实浏览器 + 官方 hook 验收
node export-index.mjs    # 更新 cases.json
```

构建脚本会：

- 把字符串字面值替换成 `String.fromCodePoint(...)`，并重命名变量；
- 按难度生成 300 / 550 / 800 块无害干扰代码，真实逻辑夹在中间；
- 自动更新首页卡片（`index.html`）、`README.md` 靶场表格、`WRITEUPS.md` 索引。

提交前请确保 `node verify.mjs --lint` 全部通过，并把生成的 `<slug>.html` 与 `cases.json` 一并提交。

### 自动化回归

仓库提供三层自动化，方便外部脚本全量回归：

1. **验收动作/断言即数据**：`case.json` 的 `verify` 全部是纯数据，不依赖 Node；
2. **`cases.json` 契约**：`node tools/export-index.mjs` 导出全部靶场、动作、断言和 `hookExpectation`（`marked` / `blind` / `none`），Python / Go / 自研 CDP 驱动可直接消费；
3. **机器可读报告**：`node tools/verify.mjs --json --report tools/reports/verify-report.json`，CI 用 `jq '.summary'` 即可判断是否全绿；
4. **覆盖矩阵**：`node tools/coverage-matrix.mjs` 从各 `case.json` 自动生成 [docs/HOOK-COVERAGE.md](docs/HOOK-COVERAGE.md)，回答“覆盖了哪些机制、哪些是盲区、还缺什么”。

`tools/drive-all.mjs` 是一份不依赖内部库、只消费 `cases.json` 的最小外部驱动示例。`tools/probe-hook.mjs` 则单独验证“注入的 hook 行为是否仍符合预期”，避免 hook 升级导致靶场结论失真。

CI（`.github/workflows/verify.yml`）每次 push / PR 会依次执行：case.json lint → 产物可复现校验 → `cases.json` 一致性 → hook 探针 → 全量浏览器验收，并上传 JSON 报告。

## 🤝 参与贡献

我们欢迎各种形式的贡献，包括但不限于：

- 提交新靶场提案
- 完善现有靶场文档
- 修复代码问题
- 分享逆向分析案例与解决方案

### 贡献流程

1. Fork本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交修改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送分支 (`git push origin feature/AmazingFeature`)
5. 发起Pull Request

## 📜 开源协议

本项目采用 [MIT License](/LICENSE)

## 📞 联系方式

- 💬 Telegram群组: [@jsreijsrei](https://t.me/jsreijsrei)
- 📧 邮箱: [cc11001100@qq.com](mailto:cc11001100@qq.com)
- 🐛 问题反馈: [GitHub Issues](https://github.com/JSREI/jQuery-hook-goat/issues)

## 👥 技术交流

### 逆向技术交流微信群

<img src="https://cdn.jsdelivr.net/gh/JSREI/.github/profile/README.assets/image-20241016230653669.png" width="200" alt="逆向技术交流微信群">

如群二维码过期，可以添加个人微信，发送【逆向群】加入：

<img src="https://cdn.jsdelivr.net/gh/JSREI/.github/profile/README.assets/image-20231030132026541-7614065.png" width="200" alt="个人微信">

### Telegram交流群

[点此加入](https://t.me/jsreijsrei) 或扫码：

<img src="https://cdn.jsdelivr.net/gh/JSREI/.github/profile/README.assets/image-20241016231143315.png" width="200" alt="Telegram群二维码">

---

> 由 [JSREI](https://github.com/JSREI) 团队维护 | 助力JavaScript逆向工程技能提升 🚀