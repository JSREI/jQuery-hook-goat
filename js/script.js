// 获取 GitHub 仓库的 star 数量
async function getGitHubStars(repoUrl) {
    // 检查本地缓存
    const cacheKey = `github-stars-${repoUrl}`;
    const cachedData = localStorage.getItem(cacheKey);

    if (cachedData) {
        try {
            const { stars, timestamp } = JSON.parse(cachedData);
            const cacheTime = new Date(timestamp);
            const now = new Date();

            // 检查缓存是否在1小时内
            const hourInMs = 60 * 60 * 1000;
            if (now - cacheTime < hourInMs) {
                console.log(`使用缓存的 Star 数据: ${repoUrl}`);
                return stars;
            }
        } catch (e) {
            console.error('解析缓存数据出错:', e);
            // 缓存数据解析错误，继续请求新数据
        }
    }

    // 缓存不存在或已过期，发起新请求
    const apiUrl = `https://api.github.com/repos/${repoUrl}`;
    try {
        console.log(`获取 ${repoUrl} 的 Star 数据...`);
        const response = await fetch(apiUrl);
        const data = await response.json();

        if (data.stargazers_count !== undefined) {
            // 将数据存入缓存
            const cacheData = {
                stars: data.stargazers_count,
                timestamp: new Date().toISOString()
            };
            localStorage.setItem(cacheKey, JSON.stringify(cacheData));

            return data.stargazers_count;
        } else {
            throw new Error('API 返回数据格式不正确');
        }
    } catch (error) {
        console.error('Error fetching GitHub stars:', error);

        // 如果请求失败但有缓存，返回过期的缓存数据
        if (cachedData) {
            try {
                const { stars } = JSON.parse(cachedData);
                console.log('使用过期的缓存数据');
                return stars;
            } catch (e) {
                // 忽略缓存解析错误
            }
        }

        return '加载失败';
    }
}

// 更新页面上的 star 数量
async function updateStars() {
    const jqueryHookStars = await getGitHubStars('JSREI/jQuery-hook');
    const jqueryHookGoatStars = await getGitHubStars('JSREI/jQuery-hook-goat');

    // 更新导航栏上的 star 数量
    document.getElementById('stars-jquery-hook').innerHTML = `<i class="far fa-star"></i> ${jqueryHookStars}`;
    document.getElementById('stars-jquery-hook-goat').innerHTML = `<i class="far fa-star"></i> ${jqueryHookGoatStars}`;
}

// 页面加载时更新 star 数量
updateStars();

// ---------------------------------------------------------------- 页面导航
// 各区块高度不再固定为 100vh（靶场卡片数量会持续增长），改为普通滚动，
// 用 IntersectionObserver 维护导航点和菜单项的激活状态，避免劫持滚轮事件。

const sections = document.querySelectorAll('.section');
const navDots = document.querySelectorAll('.page-nav a');
const navMenuItems = document.querySelectorAll('.nav-menu-item');

function activateNav(index) {
    navDots.forEach((dot, i) => dot.classList.toggle('active', i === index));
    navMenuItems.forEach(item => {
        const target = item.getAttribute('href');
        if (target && target.startsWith('#')) {
            item.classList.toggle('active', `#${sections[index] ? sections[index].id : ''}` === target);
        }
    });
}

if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const index = Array.from(sections).indexOf(entry.target);
                if (index >= 0) {
                    activateNav(index);
                }
            }
        });
    }, { threshold: 0.45 });
    sections.forEach(section => observer.observe(section));
}

// 导航点和菜单项点击后平滑滚动（CSS 已开启 scroll-behavior）
navDots.forEach((dot, index) => {
    dot.addEventListener('click', event => {
        event.preventDefault();
        sections[index].scrollIntoView({ behavior: 'smooth' });
    });
});

// 初始化
function initNav() {
    const currentScroll = window.scrollY;
    const windowHeight = window.innerHeight;
    for (let index = 0; index < sections.length; index++) {
        const sectionTop = sections[index].offsetTop;
        const sectionBottom = sectionTop + sections[index].offsetHeight;
        if (currentScroll >= sectionTop - windowHeight / 2 && currentScroll < sectionBottom - windowHeight / 2) {
            activateNav(index);
        }
    }
}

window.addEventListener('load', initNav);
initNav();

// 初始化 Lightbox2 配置
lightbox.option({
    'resizeDuration': 300,
    'wrapAround': true,
    'albumLabel': "图片 %1 / %2",
    'fadeDuration': 300,
    'positionFromTop': 100,
    'maxWidth': window.innerWidth < 768 ? window.innerWidth - 40 : 800,
    'maxHeight': window.innerHeight < 768 ? window.innerHeight - 120 : 800
});
