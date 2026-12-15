# jQuery Hook 覆盖矩阵

> 本文件由 `node tools/coverage-matrix.mjs` 自动生成，请勿手改。

- 靶场总数：**24**
- Hook 可正常标记：**19**
- 预期盲区（靶场结论就是"Hook 看不到"）：**4**

## 机制覆盖

| 机制 | 靶场数 | 靶场 |
| --- | --- | --- |
| click / 简写 | 4 | [键盘快捷键登录](keyboard-shortcut/README.md)、[命名空间事件签名](namespaced-event/README.md)、[拖拽排序签名](mousedown-drag-sign/README.md)、[双击二次确认](dblclick-verify/README.md) |
| 键盘事件 | 2 | [键盘快捷键登录](keyboard-shortcut/README.md)、[防抖搜索签名](keyup-debounce-sign/README.md) |
| 表单事件（change/input/blur） | 4 | [下拉选项变更签名](change-event-sign/README.md)、[输入框实时签名](input-value-sign/README.md)、[多事件共用盲区](multi-space-event/README.md)（盲区）、[失焦自动校验](blur-auto-validate/README.md) |
| 指针事件（mousedown/mouseenter/contextmenu） | 3 | [拖拽排序签名](mousedown-drag-sign/README.md)、[右键菜单签名](contextmenu-sign/README.md)、[悬停预览签名](hover-preview-sign/README.md) |
| 事件委托 | 3 | [委托事件签名](delegated-event/README.md)、[拖拽排序签名](mousedown-drag-sign/README.md)、[委托提交签名](submit-delegate-sign/README.md) |
| 命名空间 | 1 | [命名空间事件签名](namespaced-event/README.md) |
| 多事件 / 共用回调 | 2 | [命名空间事件签名](namespaced-event/README.md)、[多事件共用盲区](multi-space-event/README.md)（盲区） |
| trigger / 自定义事件 | 2 | [链式触发签名](trigger-chain-sign/README.md)、[自定义事件签名](custom-event-sign/README.md)（盲区） |
| one / off | 2 | [对象式绑定盲区](object-form-event/README.md)（盲区）、[一次性令牌](one-time-token/README.md)（盲区） |
| 原生监听混用 | 1 | [原生监听混用盲区](native-listener-sign/README.md) |
| 数据流（each / 序列化） | 2 | [批量勾选汇总签名](each-collect-sign/README.md)、[JSON 请求体签名](json-body-sign/README.md) |
| 全局 Ajax 层 | 3 | [Ajax 全局签名](ajax-signature/README.md)、[全局 Ajax 数据签名](global-ajax-sign/README.md)、[自定义事件签名](custom-event-sign/README.md)（盲区） |
| 防抖 / 定时器 | 1 | [防抖搜索签名](keyup-debounce-sign/README.md) |
| 响应解密 | 1 | [响应解密](aes-decrypt/README.md) |
| 其他 | 1 | [表单提交加密参数](form-submit-sign/README.md) |

## 盲区清单

| 靶场 | 盲区原因 | 兜底手段 |
| --- | --- | --- |
| [对象式绑定盲区靶场](object-form-event/README.md) | `on({...})` 对象式绑定 | XHR 断点 / 全局搜索 |
| [一次性令牌靶场](one-time-token/README.md) | `.one()` 未被包装 | XHR 断点 / 搜索 `.one(` |
| [多事件共用盲区靶场](multi-space-event/README.md) | 同一回调多事件只记第一个（`storeToWindow` 缓存缺陷） | 全局变量 / XHR 断点 |
| [自定义事件签名靶场](custom-event-sign/README.md) | `$(document)` 非元素节点，`attr` 静默失败 | 全局变量 `cc11001100__appsubmit__*` / 搜索 `trigger` |

## 尚未覆盖的机制（可继续增加靶场）

- 暂无（当前分类均已覆盖）
