// 格式化工具函数

// 截断哈希显示
export function shortHash(hash: string, len: number = 8): string {
    if (hash.length <= len * 2) return hash;
    return `${hash.slice(0, len)}...${hash.slice(-len)}`;
}

// 截断地址显示
export function shortAddress(addr: string, len: number = 8): string {
    if (addr.length <= len * 2) return addr;
    return `${addr.slice(0, len)}...${addr.slice(-len)}`;
}

// 格式化时间戳
export function formatTimestamp(ts: number): string {
    if (ts === 0) return '-';
    const date = new Date(ts * 1000);
    return date.toLocaleString('zh-CN');
}

// 格式化相对时间
export function formatRelativeTime(ts: number): string {
    if (ts === 0) return '-';
    const now = Math.floor(Date.now() / 1000);
    const diff = now - ts;

    if (diff < 60) return `${diff} 秒前`;
    if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前`;
    return `${Math.floor(diff / 86400)} 天前`;
}

// 格式化数字（千分位）
export function formatNumber(n: number): string {
    return n.toLocaleString('zh-CN');
}
