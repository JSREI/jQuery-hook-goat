简体中文 | [English](README_en.md)

# 失焦自动校验靶场 Writeup

目录：

* [一、靶场目标](#一、靶场目标)
* [二、分析过程](#二、分析过程)
* [三、答案速查](#三、答案速查)
* [四、训练点](#四、训练点)

# 一、靶场目标

邮箱框失去焦点时自动请求：

```
GET /verify?email=bob@goat.dev&h=bc1b29dcccc6aa1d
```

页面没有按钮。目标：还原 `h`，并说明怎么触发。

# 二、分析过程

## 2.1 没有按钮怎么触发

输入邮箱后，点页面空白处或按 `Tab` 让输入框失焦即可。

## 2.2 两个输入框只有一个是入口

用 jQuery Hook 刷新后：

```
#email -> cc11001100-jquery-blur-event-function
#nick  -> cc11001100-jquery-focus-event-function
```

昵称框绑的是 `focus`（获得焦点），只做转小写，是干扰项；真正发请求的是邮箱框的 `blur`。

```js
$('#email').on('blur', function () {
    var h = CryptoJS.SHA256(email + '|' + 'blur-salt').toString().substring(0, 16);
    // ...ajax
});
```

## 2.3 注意 blur 的 Hook 缺陷

hook 0.4 对“同一回调绑定多个事件”存在盲区（见[多事件共用盲区靶场](../multi-space-event/README.md)）。本靶场的邮箱框只绑定了 `blur` 一个事件，所以属性正常出现；如果真实项目里写成 `on('focus blur', fn)`，`blur` 就可能不显示。

# 三、答案速查

```
h = sha256(email + "|blur-salt").slice(0, 16)
```

验算：

```js
CryptoJS.SHA256('bob@goat.dev|blur-salt').toString().substring(0, 16)
// => "bc1b29dcccc6aa1d"
```

# 四、训练点

1. 无按钮页面优先排查输入框的 `blur` / `focusout` / `change`；
2. 同类型事件在多个控件上都存在时，判断标准是“哪个请求真的发生了”；
3. 失焦事件在自动化验收里要用“输入后按 Tab 或点别处”来触发，直接输入不会触发。
