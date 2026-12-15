简体中文 | [English](README_en.md)

# 响应解密靶场 Writeup

目录：

* [一、靶场目标](#一、靶场目标)
* [二、分析过程](#二、分析过程)
* [三、答案速查](#三、答案速查)

# 一、靶场目标

点击"加载报表"后，页面会渲染出三行数据。页面代码里能看到一段 Base64 风格的密文，但**看不到明文**——数据是前端解密后渲染的。

目标：

1. 找到解密函数、密钥和 IV；
2. 自己解出密文，说出 10 月 1 日那一行的金额。

# 二、分析过程

## 2.1 找到入口

按"先点击、后出数据"的思路，检查 `#loadBtn`：

```
cc11001100-jquery-click-event-function="cc11001100__click__1"
```

粘贴 `cc11001100__click__1` 跟进去，去掉混淆后：

```js
$('#loadBtn').on('click', function () {
    var payload = decryptPayload(RESPONSE_CIPHERTEXT);
    renderRows(payload.rows);
    // ...
});

function decryptPayload(ciphertext) {
    var decrypted = CryptoJS.AES.decrypt(ciphertext, AES_KEY, {
        iv: AES_IV,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7
    });
    return JSON.parse(decrypted.toString(CryptoJS.enc.Utf8));
}
```

## 2.2 找回密钥和 IV

密钥和 IV 就在函数附近的字符串常量里：

```js
var AES_KEY = CryptoJS.enc.Utf8.parse('goat-report-key!');   // 16 字节
var AES_IV  = CryptoJS.enc.Utf8.parse('0123456789abcdef');   // 16 字节
```

- 密钥是 16 字节 => AES-128；
- `CryptoJS.mode.CBC` + 16 字节 IV => CBC 模式；
- `CryptoJS.pad.Pkcs7` => PKCS#7 填充。

## 2.3 离线复算

在 Console 里直接跑：

```js
var dec = CryptoJS.AES.decrypt(RESPONSE_CIPHERTEXT, CryptoJS.enc.Utf8.parse('goat-report-key!'), {
    iv: CryptoJS.enc.Utf8.parse('0123456789abcdef'),
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7
});
JSON.parse(dec.toString(CryptoJS.enc.Utf8));
```

或者换 Python：

```python
import base64, json
from Crypto.Cipher import AES
from Crypto.Util.Padding import unpad

data = base64.b64decode(CIPHERTEXT)
cipher = AES.new(b'goat-report-key!', AES.MODE_CBC, b'0123456789abcdef')
print(json.loads(unpad(cipher.decrypt(data), 16)))
```

## 2.4 这个靶场想训练什么

- "页面能看到结果、代码里找不到明文" = 解密发生在运行时；
- 密钥和 IV 一般就近写在解密函数周围，注意看 `Utf8.parse` / `Hex.parse` / Base64 常量；
- 复现时注意**模式（CBC/ECB/CTR）和填充**，差一点都解不出来。

# 三、答案速查

10 月 1 日那一行：

| 日期 | 金额 | 项目 |
| --- | --- | --- |
| 2024-10-01 | **12800** | 广告投放 |

密钥 `goat-report-key!`，IV `0123456789abcdef`，AES-128-CBC + PKCS#7。
