/**
 * 靶场真实逻辑（构建时会被混淆并混入大量干扰代码）。
 *
 * 模拟一个"快捷键登录"页面：keydown 时把账号和密码拼成摘要，
 * 用户在输入框里按 Enter 就能触发。
 *
 * 逆向要点：
 *  - 事件类型不是 click 而是 keydown，对应属性名里会写 keydown；
 *  - 加密输入框的 keydown 事件是真实入口；
 *  - 输入框上除了 keydown 之外还额外绑了 focus，用来干扰视线。
 */

(function () {
    $(document).ready(function () {
        // 干扰项：输入框获得焦点时改变边框颜色，和加密无关
        $('#username').on('focus', function () {
            $(this).css('border-color', '#2d6cdf');
        });

        // 真实入口：输入框里的 keydown
        $('#password').on('keydown', function (event) {
            if (event.keyCode !== 13) {
                return;
            }
            event.preventDefault();
            var username = $('#username').val() || 'alice';
            var password = $('#password').val() || '';
            var digest = CryptoJS.SHA256(username + ':' + password).toString().substring(0, 24);
            $.ajax({
                url: 'verify',
                type: 'POST',
                data: JSON.stringify({
                    username: username,
                    digest: digest
                }),
                contentType: 'application/json',
                dataType: 'json'
            }).fail(function () {
                // 本地没有这个接口，请求失败即可，参数已经发出
            });
            $('#kbStatus').text('已发送：username=' + username + '，digest=' + digest);
        });
    });
})();
