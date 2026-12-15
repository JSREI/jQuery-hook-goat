/**
 * 靶场真实逻辑（构建时会被混淆并混入大量干扰代码）。
 *
 * 模拟一个报表页面：接口返回 AES-128-CBC 密文，前端在 ajax 成功回调里
 * 用固定的 key / iv 解密后渲染表格。
 *
 * 逆向要点：
 *  - 页面"先点击 → 出表格"，说明解密入口在 #loadBtn 的 click 回调里；
 *  - 解密函数通常以 CryptoJS.AES.decrypt(ciphertext, key, {iv, mode, padding}) 形式出现；
 *  - 密钥和 IV 往往以字符串常量或 WordArray 的形式硬编码在附近。
 *
 * 本文件的 CipherText 常量即接口响应体，构建时会保留为字符串字面值（
 * 用于混淆的替换同样会作用到它，但不影响运行）。
 */

(function () {
    // 接口返回的密文，现实中是从服务端拿到的
    var RESPONSE_CIPHERTEXT = 'AJTRSGxWGXRSnhfpAoSL6b+DsH4bipjA16HhQYt+3tSkaYrt+OZq/4szkmIE6wbGQ4CDgbcuzwvv4z7MAdBntSVMV0j7/ZXa4xjKfptyVsD4rhNGL6XRzDJSTwbRAmi5B3kHbowUNt5ysYYtF8s/wrwgQgjprKFeRDMvmm2LhIA6MMJ3aQDm80MrwBj2rzdHavjIu+E73fp25MZEO3tZAo9Z+Bo0/UhTfHKd0euDRzxfMQmrXzEsVA8EeLNgStTt';

    var AES_KEY = CryptoJS.enc.Utf8.parse('goat-report-key!');
    var AES_IV = CryptoJS.enc.Utf8.parse('0123456789abcdef');

    /**
     * 用 AES-128-CBC 解密并 JSON.parse
     */
    function decryptPayload(ciphertext) {
        var decrypted = CryptoJS.AES.decrypt(ciphertext, AES_KEY, {
            iv: AES_IV,
            mode: CryptoJS.mode.CBC,
            padding: CryptoJS.pad.Pkcs7
        });
        return JSON.parse(decrypted.toString(CryptoJS.enc.Utf8));
    }

    function renderRows(rows) {
        var html = '';
        for (var i = 0; i < rows.length; i++) {
            var row = rows[i];
            html += '<tr><td>' + row.date + '</td><td>' + row.amount + '</td><td>' + row.item + '</td></tr>';
        }
        $('#reportBody').html(html);
    }

    $(document).ready(function () {
        $('#loadBtn').on('click', function () {
            $('#reportStatus').text('加载中…');
            // 真实系统这里会是 $.ajax，本地为了方便离线演示直接使用内置密文
            var payload = decryptPayload(RESPONSE_CIPHERTEXT);
            renderRows(payload.rows);
            $('#reportStatus').text('已加载 ' + payload.rows.length + ' 行数据');
        });
    });
})();
