# 靶场 Writeups 索引

每个靶场都配有中文图文解说（部分带英文版），建议**先自己做，卡住了再看**。

<!-- CASE_TABLE_START -->
| 靶场 | 难度 | 核心考点 | Writeup |
| --- | --- | --- | --- |
| 表单提交加密参数靶场 | ★ | jQuery 事件定位、隐藏参数、动态 Hook | [中文](form-submit-sign/README.md) · [English](form-submit-sign/README_en.md) |
| 键盘快捷键登录靶场 | ★ | keydown 事件、非 click 触发点、事件属性排查 | [中文](keyboard-shortcut/README.md) · [English](keyboard-shortcut/README_en.md) |
| 委托事件签名靶场 | ★★ | 事件委托、delegate、on(selector)、父容器排查 | [中文](delegated-event/README.md) · [English](delegated-event/README_en.md) |
| 命名空间事件签名靶场 | ★★ | 事件命名空间、event.namespace、多事件共存 | [中文](namespaced-event/README.md) · [English](namespaced-event/README_en.md) |
| Ajax 全局签名靶场 | ★★★ | $.ajaxSetup、beforeSend、请求头签名 | [中文](ajax-signature/README.md) · [English](ajax-signature/README_en.md) |
| 对象式绑定盲区靶场 | ★★★ | on 对象式绑定、Hook 盲区、$.fn.one、断点与源码搜索 | [中文](object-form-event/README.md) · [English](object-form-event/README_en.md) |
| 响应解密靶场 | ★★ | ajax success 回调、AES-CBC 解密、密钥/IV 定位 | [中文](aes-decrypt/README.md) · [English](aes-decrypt/README_en.md) |
| 下拉选项变更签名靶场 | ★ | change 事件、表单控件事件、干扰事件排除 | [中文](change-event-sign/README.md) · [English](change-event-sign/README_en.md) |
| 输入框实时签名靶场 | ★ | input 事件、实时预检、取相邻输入框的值 | [中文](input-value-sign/README.md) · [English](input-value-sign/README_en.md) |
| 拖拽排序签名靶场 | ★★ | mousedown 事件、事件对象取值、委托 click 干扰项 | [中文](mousedown-drag-sign/README.md) · [English](mousedown-drag-sign/README_en.md) |
| 双击二次确认靶场 | ★ | dblclick 事件、click 误导项、简写方法 Hook | [中文](dblclick-verify/README.md) · [English](dblclick-verify/README_en.md) |
| 原生监听混用盲区靶场 | ★★ | addEventListener 原生监听、Hook 覆盖范围、事件监听面板 / XHR 断点 | [中文](native-listener-sign/README.md) · [English](native-listener-sign/README_en.md) |
| 批量勾选汇总签名靶场 | ★★ | each 遍历、数据流追踪、:checked 选择器 | [中文](each-collect-sign/README.md) · [English](each-collect-sign/README_en.md) |
| 全局 Ajax 数据签名靶场 | ★★★ | $.ajaxPrefilter、全局请求拦截、调用栈定位 | [中文](global-ajax-sign/README.md) · [English](global-ajax-sign/README_en.md) |
| 链式触发签名靶场 | ★★ | trigger 主动触发、隐藏按钮、回调链追踪 | [中文](trigger-chain-sign/README.md) · [English](trigger-chain-sign/README_en.md) |
| 委托提交签名靶场 | ★★ | submit 委托、动态表单、容器级 Hook | [中文](submit-delegate-sign/README.md) · [English](submit-delegate-sign/README_en.md) |
| 一次性令牌靶场 | ★★ | one 一次性绑定、off 解绑、Hook 盲区 | [中文](one-time-token/README.md) · [English](one-time-token/README_en.md) |
| 防抖搜索签名靶场 | ★★ | keyup 事件、防抖 debounce、定时器断点 | [中文](keyup-debounce-sign/README.md) · [English](keyup-debounce-sign/README_en.md) |
| 多事件共用盲区靶场 | ★★★ | 空格分隔多事件、同一回调复用、Hook 0.4 缓存缺陷 | [中文](multi-space-event/README.md) · [English](multi-space-event/README_en.md) |
| 右键菜单签名靶场 | ★★ | contextmenu 事件、右键触发、preventDefault 干扰 | [中文](contextmenu-sign/README.md) · [English](contextmenu-sign/README_en.md) |
| 失焦自动校验靶场 | ★ | blur 失焦事件、无按钮交互、多元素同事件干扰 | [中文](blur-auto-validate/README.md) · [English](blur-auto-validate/README_en.md) |
| JSON 请求体签名靶场 | ★★ | JSON 请求体、contentType、序列化顺序 | [中文](json-body-sign/README.md) · [English](json-body-sign/README_en.md) |
| 悬停预览签名靶场 | ★ | mouseenter 悬停、无点击触发、鼠标位置 | [中文](hover-preview-sign/README.md) · [English](hover-preview-sign/README_en.md) |
| 自定义事件签名靶场 | ★★★ | 自定义事件、document 级监听盲区、全局变量排查 | [中文](custom-event-sign/README.md) · [English](custom-event-sign/README_en.md) |
<!-- CASE_TABLE_END -->

## 难度说明

- ★：熟悉 jQuery Hook 基本用法即可完成；
- ★★：需要知道事件委托、命名空间、防抖等 jQuery 事件机制细节；
- ★★★：需要理解全局 Ajax 拦截，或能识别 hook 的盲区并换思路。

## 学习路径建议

**入门：事件类型与基础 Hook**

1. **表单提交加密参数** → 学会用 hook 找隐藏参数；
2. **键盘快捷键登录** → 习惯“事件类型不一定是 click”；
3. **双击二次确认** → 同元素多事件时如何分辨真实入口；
4. **失焦自动校验** → 没有按钮时如何触发与排查；
5. **下拉选项变更签名** → 表单控件的 `change` 入口与干扰项排除；
6. **输入框实时签名** → `input` 实时校验与跨字段取值。

**进阶：委托、命名空间与数据流**

7. **委托事件签名** → 理解为什么按钮身上没属性；
8. **委托提交签名** → 动态表单的容器级 submit 委托；
9. **命名空间事件签名** → 学会读属性名里的命名空间；
10. **拖拽排序签名** → `mousedown` 与事件对象取值；
11. **右键菜单签名** → `contextmenu` 与 `preventDefault` 的误导；
12. **批量勾选汇总签名** → Hook 定位回调后，数据流仍要自己单步；
13. **链式触发签名** → 用户点的按钮 ≠ 发请求的按钮；
14. **防抖搜索签名** → 逻辑藏在定时器里；
15. **JSON 请求体签名** → 序列化细节决定签名结果。

**高级：全局拦截与 Hook 盲区**

16. **响应解密** → 从“找参数”扩展到“解响应”；
17. **悬停预览签名** → 触发点可以完全不用点击；
18. **Ajax 全局签名** → 把视线从 DOM 事件扩展到 `$.ajaxSetup`；
19. **全局 Ajax 数据签名** → `$.ajaxPrefilter`，hook 完全不覆盖；
20. **对象式绑定盲区** → `on({...})` 看不到时如何兜底；
21. **一次性令牌** → `.one()` / `.off()` 盲区与二次点击无请求；
22. **原生监听混用** → Hook 标记存在但指向错误方向；
23. **多事件共用盲区** → hook 0.4 的真实缓存缺陷；
24. **自定义事件签名** → `$(document)` 级监听写不了属性。

各机制与盲区的总览见 [docs/HOOK-COVERAGE.md](docs/HOOK-COVERAGE.md)（自动生成）。

## 如何验证自己的答案

每个靶场目录下的 `case.json` 里 `verify` 字段写明了自动化验收方式。想本地跑一遍：

```bash
cd tools
npm install
node verify.mjs --lint
```

它会用真实浏览器加载页面、注入官方 jQuery Hook、模拟操作，并断言请求参数与 hook 标记是否符合预期。

想用别的语言做全量回归？读仓库根目录的 [cases.json](cases.json) 即可，动作和断言都是纯数据；`tools/drive-all.mjs` 是一份最小外部驱动示例。
