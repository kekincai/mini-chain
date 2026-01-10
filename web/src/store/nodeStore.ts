// 节点状态管理
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { setBaseUrl, getBaseUrl } from '../api/client';

interface NodeState {
    // 当前节点 URL
    currentNode: string;
    // 节点列表
    nodes: string[];
    // 设置当前节点
    setCurrentNode: (url: string) => void;
    // 添加节点
    addNode: (url: string) => void;
    // 删除节点
    removeNode: (url: string) => void;
}

// 默认节点列表
const defaultNodes = [
    'http://127.0.0.1:8001',
    'http://127.0.0.1:8002',
    'http://127.0.0.1:8003',
];

export const useNodeStore = create<NodeState>()(
    persist(
        (set) => ({
            currentNode: getBaseUrl(),
            nodes: defaultNodes,

            setCurrentNode: (url: string) => {
                setBaseUrl(url);
                set({ currentNode: url });
            },

            addNode: (url: string) => {
                set((state) => ({
                    nodes: state.nodes.includes(url) ? state.nodes : [...state.nodes, url],
                }));
            },

            removeNode: (url: string) => {
                set((state) => ({
                    nodes: state.nodes.filter((n) => n !== url),
                }));
            },
        }),
        {
            name: 'node-storage',
        }
    )
);
