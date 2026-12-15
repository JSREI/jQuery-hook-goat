/**
 * 靶场真实逻辑（构建时会被混淆并混入大量干扰代码）。
 *
 * 模拟删除用户的双击确认：用 $.fn.dblclick 简写绑定，双击时生成确认码。
 *
 * 逆向要点：
 *  - 简写方法会被 hook 包装，属性名是
 *    cc11001100-jquery-dblclick-event-function；
 *  - 同一按钮上还绑了 click 用来切换高亮，点一次不会有请求；
 *  - 需要双击才能触发加密，单次 click 是典型的误导点。
 */

(function () {
    var CONFIRM_PREFIX = 'confirm:';

    /**
     * conf = sha256(用户名) 前 16 位
     */
    function buildConfirmCode(name) {
        return CryptoJS.SHA256(name).toString().substring(0, 16);
    }

    $(document).ready(function () {
        // 干扰项：单击只切换按钮样式
        $('.del-btn').on('click', function () {
            $(this).toggleClass('active');
        });

        // 真实入口：dblclick 简写
        $('.del-btn').dblclick(function () {
            var name = $(this).attr('data-name');
            var conf = buildConfirmCode(name);
            $('#delStatus').text('确认删除 ' + name + '，conf=' + conf);
            $.ajax({
                url: 'verify',
                type: 'GET',
                data: {
                    name: name,
                    conf: conf
                },
                dataType: 'json'
            }).fail(function () {
                // 本地没有该接口
            });
        });
    });
})();
