/**
 * 靶场真实逻辑（构建时会被混淆并混入大量干扰代码）。
 *
 * 模拟一个 jQuery 与原生 DOM 混用的老系统：
 *  - 按钮上确实有一个 jQuery click，但只负责更新提示文字；
 *  - 真正发请求、算 sig 的是同一个按钮上的原生 addEventListener；
 *  - jQuery Hook 只 Hook jQuery 的绑定，看不到原生监听。
 *
 * 逆向要点：
 *  - hook 会在按钮上留下 cc11001100-jquery-click-event-function，
 *    但跟进去只能看到一句提示，不含加密——不要被它骗了；
 *  - 真正的入口需要用 Chrome DevTools 的 "Event Listener" 面板查看原生
 *    click 监听，或者在 XHR/fetch 断点的调用栈上往下找；
 *  - 也可以在控制台重写 EventTarget.prototype.addEventListener 观察注册过程。
 */

(function () {
    var NATIVE_SALT = 'native-salt';

    /**
     * sig = sha256(用户名 + ':' + 密码 + '|' + 固定盐) 前 16 位
     */
    function buildNativeSign(username, password) {
        return CryptoJS.SHA256(username + ':' + password + '|' + NATIVE_SALT).toString().substring(0, 16);
    }

    $(document).ready(function () {
        // 干扰项：jQuery 绑的 click，只更新提示，不含加密
        $('#loginBtn').on('click', function () {
            $('#nativeStatus').text('正在校验登录信息…');
        });

        // 真实入口：原生监听，jQuery Hook 看不到
        document.querySelector('#loginBtn').addEventListener('click', function () {
            var username = document.querySelector('#username').value || 'alice';
            var password = document.querySelector('#password').value || 'goat2024';
            var sig = buildNativeSign(username, password);
            $.ajax({
                url: 'verify',
                type: 'GET',
                data: {
                    username: username,
                    sig: sig
                },
                dataType: 'json'
            }).fail(function () {
                // 本地没有该接口
            });
        });
    });
})();
