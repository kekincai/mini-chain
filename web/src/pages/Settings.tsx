// 设置页面 - 节点管理
import { useState } from 'react';
import { useNodeStore } from '../store/nodeStore';
import { useToast } from '../components/Toast';

export default function Settings() {
    const { currentNode, nodes, setCurrentNode, addNode, removeNode } = useNodeStore();
    const { showToast, ToastComponent } = useToast();
    const [newNode, setNewNode] = useState('');

    // 添加节点
    const handleAddNode = () => {
        if (!newNode.trim()) return;

        // 简单验证 URL 格式
        if (!newNode.startsWith('http://') && !newNode.startsWith('https://')) {
            showToast('请输入有效的 URL（以 http:// 或 https:// 开头）', 'error');
            return;
        }

        addNode(newNode.trim());
        setNewNode('');
        showToast('节点已添加', 'success');
    };

    // 删除节点
    const handleRemoveNode = (url: string) => {
        if (nodes.length <= 1) {
            showToast('至少保留一个节点', 'error');
            return;
        }
        if (url === currentNode) {
            // 切换到其他节点
            const other = nodes.find((n) => n !== url);
            if (other) setCurrentNode(other);
        }
        removeNode(url);
        showToast('节点已删除', 'success');
    };

    return (
        <div>
            <h1 className="text-2xl font-bold mb-6">设置</h1>

            {/* 节点管理 */}
            <div className="bg-gray-800 rounded-lg border border-gray-700 p-6 mb-6">
                <h2 className="text-lg font-semibold mb-4">节点管理</h2>

                {/* 添加节点 */}
                <div className="flex gap-2 mb-4">
                    <input
                        type="text"
                        value={newNode}
                        onChange={(e) => setNewNode(e.target.value)}
                        placeholder="http://127.0.0.1:8004"
                        className="flex-1 bg-gray-700 border border-gray-600 rounded px-3 py-2 
                       focus:outline-none focus:border-blue-500"
                        onKeyDown={(e) => e.key === 'Enter' && handleAddNode()}
                    />
                    <button
                        onClick={handleAddNode}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded transition-colors"
                    >
                        添加
                    </button>
                </div>

                {/* 节点列表 */}
                <div className="space-y-2">
                    {nodes.map((node) => (
                        <div
                            key={node}
                            className={`flex items-center justify-between p-3 rounded border
                          ${node === currentNode
                                    ? 'bg-blue-900/30 border-blue-700'
                                    : 'bg-gray-700/50 border-gray-600'
                                }`}
                        >
                            <div className="flex items-center gap-3">
                                <input
                                    type="radio"
                                    name="currentNode"
                                    checked={node === currentNode}
                                    onChange={() => setCurrentNode(node)}
                                    className="w-4 h-4 text-blue-600"
                                />
                                <span className="font-mono text-sm">{node}</span>
                                {node === currentNode && (
                                    <span className="px-2 py-0.5 bg-blue-600 text-xs rounded">当前</span>
                                )}
                            </div>
                            <button
                                onClick={() => handleRemoveNode(node)}
                                className="text-red-400 hover:text-red-300 text-sm"
                            >
                                删除
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            {/* 关于 */}
            <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
                <h2 className="text-lg font-semibold mb-4">关于</h2>
                <div className="text-gray-400 space-y-2">
                    <p>Mini-Chain 区块链浏览器</p>
                    <p>一个用于学习区块链原理的最小实现</p>
                    <p className="text-sm">
                        功能：PoW 共识 | Account Model | Ed25519 签名 | HTTP P2P
                    </p>
                </div>
            </div>

            {ToastComponent}
        </div>
    );
}
