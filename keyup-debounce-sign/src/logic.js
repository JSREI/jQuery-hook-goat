/**
 * 靶场真实逻辑（构建时会被混淆并混入大量干扰代码）。
 *
 * 模拟序列号查询：keyup 触发，但外面套了一层 300ms 防抖。
 *
 * 逆向要点：
 *  - hook 属性名是 keyup，入口本身容易找到；
 *  - 难点是防抖：连续输入只会发最后一次请求，打断点要等定时器触发；
 *  - 校验值 q 依赖最终输入值，快速输入时中间态的请求根本不存在。
 */

(function () {
    var KEYUP_SALT = 'keyup-salt';
    var debounceTimer = null;

    /**
     * q = md5(序列号 + '|' + 固定盐) 前 12 位
     */
    function buildQueryKey(serial) {
        return CryptoJS.MD5(serial + '|' + KEYUP_SALT).toString().substring(0, 12);
    }

    $(document).ready(function () {
        $('#serial').on('keyup', function () {
            var serial = $(this).val();
            if (debounceTimer) {
                clearTimeout(debounceTimer);
            }
            debounceTimer = setTimeout(function () {
                if (!serial) {
                    return;
                }
                var q = buildQueryKey(serial);
                $('#keyupStatus').text('查询 ' + serial + '，q=' + q);
                $.ajax({
                    url: 'verify',
                    type: 'GET',
                    data: {
                        serial: serial,
                        q: q
                    },
                    dataType: 'json'
                }).fail(function () {
                    // 本地没有该接口
                });
            }, 300);
        });
    });
})();
