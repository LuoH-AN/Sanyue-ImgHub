// Demo 数据生成：固定种子，生成带目录层级的文件列表
// 与真实 API 对齐：files[].name 为根相对全路径，directories 为根相对路径字符串数组
const DEMO_DIRS = ['wallpapers', 'screenshots', 'uploads', 'uploads/2026', 'avatars'];
const FILE_TYPES = [
    { ext: 'jpg', fileType: 'image/jpeg' },
    { ext: 'png', fileType: 'image/png' },
    { ext: 'webp', fileType: 'image/webp' },
    { ext: 'mp4', fileType: 'video/mp4' },
    { ext: 'mp3', fileType: 'audio/mpeg' },
    { ext: 'zip', fileType: 'application/zip' }
];
const CHANNELS = ['TelegramNew', 'CloudflareR2', 'S3', 'Discord'];
const TAG_POOL = ['旅行', '壁纸', '截图', '音乐', '备份', '工作', '学习'];
// 文件落点：根目录或叶子目录（决定 name 前缀）
const LOCATIONS = ['', '', 'wallpapers/', 'screenshots/', 'uploads/2026/', 'avatars/'];

// 简单可复现的伪随机
function mulberry32(seed) {
    return function() {
        let t = (seed += 0x6d2b79f5);
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function fmtDate(d) {
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export function createDemoFileList() {
    const rand = mulberry32(20260828);
    const now = Date.now();
    const files = [];

    for (let i = 0; i < 87; i++) {
        const type = FILE_TYPES[Math.floor(rand() * FILE_TYPES.length)];
        const location = LOCATIONS[Math.floor(rand() * LOCATIONS.length)];
        const name = `${location}demo-file-${String(i + 1).padStart(3, '0')}.${type.ext}`;
        const tags = rand() > 0.4
            ? [TAG_POOL[Math.floor(rand() * TAG_POOL.length)]]
            : [];
        if (rand() > 0.7) tags.push(TAG_POOL[Math.floor(rand() * TAG_POOL.length)]);
        const date = new Date(now - Math.floor(rand() * 60 * 24 * 3600 * 1000));
        files.push({
            name,
            isFolder: false,
            selected: false,
            metadata: {
                FileName: name,
                FileType: type.fileType,
                FileSize: Math.floor(rand() * 5 * 1024 * 1024) + 10240,
                LastModified: fmtDate(date),
                UploadTime: fmtDate(date),
                UploadIP: `10.0.${Math.floor(rand() * 255)}.${Math.floor(rand() * 255)}`,
                Channel: CHANNELS[Math.floor(rand() * CHANNELS.length)],
                ChannelName: 'Demo Channel',
                Tags: tags,
                ListType: 'None',
                Label: 'normal'
            }
        });
    }
    return { files, directories: [...DEMO_DIRS] };
}
