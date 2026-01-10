// API 客户端 - 封装所有后端请求
import type {
    HealthResponse,
    ChainResponse,
    StateResponse,
    MempoolResponse,
    TxResponse,
    MineResponse,
    PeersResponse,
    Tx,
} from './types';

// 获取当前节点 URL
let baseUrl = localStorage.getItem('nodeUrl') || 'http://127.0.0.1:8001';

export function getBaseUrl(): string {
    return baseUrl;
}

export function setBaseUrl(url: string): void {
    baseUrl = url;
    localStorage.setItem('nodeUrl', url);
}

// 通用请求函数
async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const url = `${baseUrl}${path}`;
    const response = await fetch(url, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers,
        },
    });

    if (!response.ok) {
        const text = await response.text();
        throw new Error(`请求失败: ${response.status} ${text}`);
    }

    return response.json();
}

// API 方法
export const api = {
    // 健康检查
    async getHealth(): Promise<HealthResponse> {
        return request<HealthResponse>('/health');
    },

    // 获取完整链
    async getChain(): Promise<ChainResponse> {
        return request<ChainResponse>('/chain');
    },

    // 获取状态
    async getState(): Promise<StateResponse> {
        return request<StateResponse>('/state');
    },

    // 获取交易池
    async getMempool(): Promise<MempoolResponse> {
        return request<MempoolResponse>('/mempool');
    },

    // 提交交易
    async postTx(tx: Tx): Promise<TxResponse> {
        return request<TxResponse>('/tx', {
            method: 'POST',
            body: JSON.stringify(tx),
        });
    },

    // 挖矿
    async mine(maxTx: number = 100): Promise<MineResponse> {
        return request<MineResponse>('/mine', {
            method: 'POST',
            body: JSON.stringify({ maxTx }),
        });
    },

    // 获取 peers
    async getPeers(): Promise<PeersResponse> {
        return request<PeersResponse>('/peers');
    },
};
