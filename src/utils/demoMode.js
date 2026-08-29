// Demo 模式：为无后端的静态预览（GitHub Pages）提供假数据
// 仅当构建时设置 VUE_APP_DEMO_MODE=true 时激活，生产部署不受影响
import { createDemoFileList } from './demoData';

const DEMO_FLAG = String(process.env.VUE_APP_DEMO_MODE || '').toLowerCase() === 'true';
// demo 预览站访问密码（构建时注入；默认 demo1234）
const DEMO_PASSWORD = process.env.VUE_APP_DEMO_PASSWORD || 'demo1234';
const DEMO_AUTH_KEY = 'demo-auth-ok';

function isDemo() {
    return DEMO_FLAG;
}

function isDemoAuthed() {
    try {
        return sessionStorage.getItem(DEMO_AUTH_KEY) === '1';
    } catch (e) {
        return false;
    }
}

function setDemoAuthed(ok) {
    try {
        if (ok) sessionStorage.setItem(DEMO_AUTH_KEY, '1');
        else sessionStorage.removeItem(DEMO_AUTH_KEY);
    } catch (e) { /* 忽略 */ }
}

// 拦截原生 fetch（fetchWithAuth 底层）
function patchFetch() {
    const originalFetch = window.fetch.bind(window);
    window.fetch = async (input, init) => {
        const url = typeof input === 'string' ? input : (input && input.url) || '';
        const handled = handleApiUrl(url, init);
        if (handled) return handled;
        return originalFetch(input, init);
    };
}

// 拦截 axios 实例（路由守卫的 sessionCheck 等）
function patchAxios(axiosInstance) {
    axiosInstance.interceptors.request.use(async (config) => {
        const url = config.url || '';
        const handled = handleApiUrl(url, {
            method: (config.method || 'get').toUpperCase(),
            body: config.data
        });
        if (handled) {
            const status = handled.status;
            const data = await handled.json();
            config.adapter = () => status >= 200 && status < 300
                ? Promise.resolve({ data, status, statusText: 'OK', headers: {}, config })
                : Promise.reject({
                    // 构造 axios 风格错误，让调用方的 error.response 分支生效
                    response: { data, status, statusText: 'Error', headers: {}, config },
                    isAxiosError: true,
                    config
                });
        }
        return config;
    });
}

function safeParseBody(body) {
    if (!body) return null;
    if (typeof body === 'object') return body;
    try {
        return JSON.parse(body);
    } catch (e) {
        return null;
    }
}

// 按 URL 返回伪造 Response；不匹配返回 null
function handleApiUrl(url, init) {
    if (!isDemo()) return null;
    const clean = url.replace(/^\/api/, '').split('?')[0];
    const method = (init && init.method) || 'GET';

    // 认证：demo 登录闸门（未登录时返回未认证，路由守卫会弹回登录页）
    if (clean === '/auth/sessionCheck') {
        const authed = isDemoAuthed();
        return jsonResponse({
            adminRequired: true,
            userRequired: true,
            valid: authed,
            authType: authed ? 'admin' : null
        });
    }
    // 登录：校验 demo 密码（adminLogin 用 username+password；login 用 authCode）
    if (clean === '/auth/adminLogin' || clean === '/auth/login') {
        const body = safeParseBody(init && init.body);
        const supplied = body && (body.password || body.authCode);
        const ok = isDemo() && typeof supplied === 'string' && supplied === DEMO_PASSWORD;
        if (ok) {
            setDemoAuthed(true);
            return jsonResponse({ success: true });
        }
        return Promise.resolve(new Response(JSON.stringify({ error: 'unauthorized' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' }
        }));
    }
    if (clean === '/auth/logout') {
        setDemoAuthed(false);
        return jsonResponse({ success: true });
    }

    // 管理列表（含 start/count 参数从原 URL 解析）
    if (clean === '/manage/list') {
        const params = new URLSearchParams(url.split('?')[1] || '');
        const start = parseInt(params.get('start') || '0', 10);
        const count = parseInt(params.get('count') || '60', 10);
        const full = createDemoFileList();
        const files = full.files.slice(start, start + count);
        return jsonResponse({
            isIndexedResponse: true,
            files,
            directories: start === 0 ? full.directories : []
        });
    }

    // 渠道列表
    if (clean === '/channels') {
        return jsonResponse([
            { name: 'Telegram', Channel: 'TelegramNew', disabled: false },
            { name: 'Cloudflare R2', Channel: 'CloudflareR2', disabled: false },
            { name: 'S3', Channel: 'S3', disabled: false }
        ]);
    }

    // 用户配置（UploadHome 需要的最小字段集）
    if (clean === '/userConfig') {
        return jsonResponse({
            siteTitle: 'Sanyue ImgHub (Demo)',
            ownerName: 'Sanyue',
            urlPrefix: 'https://picsum.photos/seed/',
            defaultUploadChannel: 'telegram',
            defaultUploadNameType: 'default',
            defaultUploadFolder: '',
            showDirectorySuggestions: true,
            defaultCustomerCompress: false,
            defaultCompressQuality: 4,
            defaultCompressBar: 5,
            defaultConvertToWebp: false,
            wallpaperEnabled: false,
            announcement: '',
            bkInterval: 3000,
            bkOpacity: 1,
            defaultLanguage: 'zh-CN'
        });
    }

    // Bing 壁纸（背景关闭时不会真正用到）
    if (clean === '/bing/wallpaper') {
        return jsonResponse({ data: [] });
    }

    // 文件本体（预览图）：picsum 占位（demo 下用直接 URL，不走拦截）
    if (clean.startsWith('/file/')) {
        return jsonResponse({ demo: true });
    }

    // 其余管理操作：成功空响应
    if (clean.startsWith('/manage/') || clean.startsWith('/userConfig')) {
        return jsonResponse({ success: true });
    }

    return null;
}

function jsonResponse(obj) {
    return Promise.resolve(new Response(JSON.stringify(obj), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
    }));
}

// demo 文件预览链接（img/video src 直连，必须返回可直接加载的绝对 URL）
export function demoFileUrl(filename) {
    const seed = encodeURIComponent(String(filename).replace(/[?#].*$/, ''));
    const lower = seed.toLowerCase();
    if (/\.(mp4|webm|mov|avi)$/.test(lower)) {
        // 视频占位（小样本视频）
        return 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';
    }
    if (/\.(mp3|wav|ogg|flac)$/.test(lower)) {
        return 'https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3';
    }
    if (/\.(jpe?g|png|webp|gif|bmp|avif|svg|heic|heif)$/.test(lower)) {
        return `https://picsum.photos/seed/${seed}/600/400`;
    }
    return '';
}

export function isDemoMode() {
    return isDemo();
}

export function setupDemo(axiosInstance) {
    if (!isDemo()) return;
    console.info('[demo] Demo mode enabled: API calls are intercepted with mock data.');
    patchFetch();
    if (axiosInstance) patchAxios(axiosInstance);
    // demo 模式标记（页面角标用）
    document.documentElement.setAttribute('data-demo-mode', 'true');
}
