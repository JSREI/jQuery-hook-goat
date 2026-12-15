/**
 * 靶场真实逻辑（构建时会被混淆并混入大量干扰代码）。
 *
 * 模拟邮箱绑定：blur 时自动校验并请求。
 *
 * 逆向要点：
 *  - 触发点是 blur（失焦），hook 属性名是 blur；
 *  - 页面没有按钮，必须"输入后点到别处/按 Tab"才会触发；
 *  - 昵称框绑的是 focus（获得焦点），是干扰项。
 */

(function () {
    var BLUR_SALT = 'blur-salt';

    /**
     * h = sha256(邮箱 + '|' + 固定盐) 前 16 位
     */
    function buildEmailHash(email) {
        return CryptoJS.SHA256(email + '|' + BLUR_SALT).toString().substring(0, 16);
    }

    $(document).ready(function () {
        // 干扰项：昵称获得焦点时只做格式化
        $('#nick').on('focus', function () {
            $(this).val($(this).val().toLowerCase());
        });

        // 真实入口：邮箱失焦
        $('#email').on('blur', function () {
            var email = $(this).val() || 'bob@goat.dev';
            if (email.indexOf('@') === -1) {
                $('#blurStatus').text('邮箱格式不正确');
                return;
            }
            var h = buildEmailHash(email);
            $('#blurStatus').text('校验 ' + email + '，h=' + h);
            $.ajax({
                url: 'verify',
                type: 'GET',
                data: {
                    email: email,
                    h: h
                },
                dataType: 'json'
            }).fail(function () {
                // 本地没有该接口
            });
        });
    });
})();
