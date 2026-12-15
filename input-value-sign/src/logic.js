/**
 * 靶场真实逻辑（构建时会被混淆并混入大量干扰代码）。
 *
 * 模拟注册页的"用户名占用预检"：输入过程中实时计算指纹并发请求。
 *
 * 逆向要点：
 *  - 触发点是 input，hook 属性名是 cc11001100-jquery-input-event-function；
 *  - 两个输入框都绑了 input，但真正参与加密的是用户名框的回调；
 *  - 在 hook 回调里单步时能看到指纹把 password 也拼了进去。
 */

(function () {
    var INPUT_SALT = ':goat2024';

    /**
     * fp = sha256(用户名 + ':' + 密码) 前 16 位
     */
    function buildFingerprint(username, password) {
        return CryptoJS.SHA256(username + ':' + password).toString().substring(0, 16);
    }

    $(document).ready(function () {
        // 干扰项：密码框的 input 只更新提示，不参与加密
        $('#password').on('input', function () {
            $('#inputStatus').text('密码长度：' + $(this).val().length);
        });

        // 真实入口：用户名框的 input 回调里计算指纹
        $('#username').on('input', function () {
            var username = $(this).val();
            var password = $('#password').val() || 'goat2024';
            if (!username) {
                $('#fpPreview').text('');
                return;
            }
            var fp = buildFingerprint(username, password);
            $('#fpPreview').text('指纹 fp=' + fp);
            $('#inputStatus').text('正在预检用户名：' + username);
            $.ajax({
                url: 'verify',
                type: 'GET',
                data: {
                    username: username,
                    fp: fp
                },
                dataType: 'json'
            }).fail(function () {
                // 本地没有该接口
            });
        });
    });
})();
