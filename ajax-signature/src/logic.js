/**
 * 靶场真实逻辑（构建时会被混淆并混入大量干扰代码）。
 *
 * 模拟一个统一给所有 Ajax 请求加签名的后台系统：
 *  - 通过 $.ajaxSetup 注册全局 beforeSend，给每个请求追加 X-Sign 头；
 *  - 签名对象是 URL 里的查询串（不含路径）；
 *  - 页面上的天气查询只是一个引子，重点是这个全局拦截器。
 *
 * 逆向要点：
 *  - 请求签名不在具体的业务回调里，而在全局 ajaxSetup 上；
 *  - hook 会检测到 $.ajaxSetup 调用，把处理函数挂到全局变量
 *    cc11001100__ajaxSetup__1，控制台里直接粘贴即可跟进去。
 */

(function () {
    var AJAX_SECRET = 'ajax-secret';

    /**
     * 对查询串做 HmacSHA256 签名，取前 24 位
     */
    function signQuery(queryString) {
        return CryptoJS.HmacSHA256(queryString, AJAX_SECRET).toString().substring(0, 24);
    }

    $(document).ready(function () {
        $.ajaxSetup({
            beforeSend: function (xhr, settings) {
                var index = settings.url.indexOf('?');
                var queryString = index >= 0 ? settings.url.substring(index + 1) : '';
                xhr.setRequestHeader('X-Sign', signQuery(queryString));
            }
        });

        $('#queryBtn').on('click', function () {
            var city = $('#city').val();
            $('#ajaxStatus').text('正在查询 ' + city + ' 的天气…');
            $.ajax({
                url: 'api/weather.json',
                type: 'GET',
                data: {
                    city: city
                },
                dataType: 'json'
            }).done(function (resp) {
                $('#ajaxStatus').text('查询完成：' + JSON.stringify(resp));
            }).fail(function () {
                $('#ajaxStatus').text('请求已发出：城市=' + city + '（签名头见 Network 面板）');
            });
        });
    });
})();
