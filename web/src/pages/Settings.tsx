// 设置页面 - Notion 风格
import { useState } from 'react';
import { Plus, Trash2, Link } from 'lucide-react';
import { useNodeStore } from '../store/nodeStore';
import { useToast } from '../components/Toast';

export default function Settings() {
    const { currentNode, nodes, setCurrentNode, addNode, removeNode } = useNodeStore();
    const { showToast, ToastComponent } = useToast();
    const [newNode, setNewNode] = useState('');

    const handleAddNode = () => {
        if (!newNode.trim()) return;

        if (!newNode.startsWith('http://') && !newNode.startsWith('https://')) {
            showToast('请输入有效的 URL', 'error');
            return;
        }

        addNode(newNode.trim());
        setNewNode('');
        showToast('节点已添加', 'success');
    };

    const handleRemoveNode = (url: string) => {
        if (nodes.length <= 1) {
            showToast('至少保留一个节点', 'error');
            return;
        }
        if (url === currentNode) {
            const other = nodes.find((n) => n !== url);
            if (other) setCurrentNode(other);
        }
        removeNode(url);
        showToast('节点已删除', 'success');
    };

    return (
        <div>
            <h1 className="text-3xl font-bold text-[#37352f] mb-2">设置</h1>
            <p className="text-[#787774] mb-8">管理节点连接和应用配置</p>

            {/* 节点管理 */}
            <div className="border border-[#e9e9e7] rounded-lg p-6 mb-6">
                <h2 className="font-semibold text-[#37352f] mb-6">节点管理</h2>

                {/* 添加节点 */}
                <div className="flex gap-3 mb-6">
                    <input
                        type="text"
                        value={newNode}
                        onChange={(e) => setNewNode(e.target.value)}
                        placeholder="http://127.0.0.1:8004"
                        className="notion-input flex-1"
                        onKeyDown={(e) => e.key === 'Enter' && handleAddNode()}
                    />
                    <button onClick={handleAddNode} className="notion-btn notion-btn-primary">
                        <Plus className="w-4 h-4" /> 添加
                    </button>
                </div>

                {/* 节点列表 */}
                <div className="space-y-2">
                    {nodes.map((node) => (
                        <div
                            key={node}
                            className={`flex items-center justify-between px-4 py-3 rounded-lg border transition-all
                          ${node === currentNode
                                    ? 'bg-[#e7f3ff] border-[#2383e2]'
                                    : 'bg-[#f7f6f3] border-transparent hover:border-[#e9e9e7]'
                                }`}
                        >
                            <label className="flex items-center gap-4 cursor-pointer flex-1">
                                <input
                                    type="radio"
                                    name="currentNode"
                                    checked={node === currentNode}
                                    onChange={() => setCurrentNode(node)}
                                    className="w-4 h-4 text-[#2383e2]"
                                />
                                <div className="flex items-center gap-2">
                                    <Link className="w-4 h-4 text-[#787774]" />
                                    <span className="font-mono text-[#37352f]">{node}</span>
                                    {node === currentNode && (
                                        <span className="notion-tag bg-[#e7f3ff] text-[#2383e2] ml-2">当前</span>
                                    )}
                                </div>
                            </label>
                            <button
                                onClick={() => handleRemoveNode(node)}
                                className="notion-btn notion-btn-danger"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            {/* 关于 */}
            <div className="border border-[#e9e9e7] rounded-lg p-6">
                <h2 className="font-semibold text-[#37352f] mb-4">关于</h2>
                <div className="flex items-start gap-4 mb-4">
                    <div className="w-12 h-12 bg-[#37352f] rounded-lg flex items-center justify-center text-white text-xl font-bold">
                        M
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-[#37352f]">Mini-Chain</h3>
                        <p className="text-sm text-[#787774]">区块链浏览器 v1.0</p>
                    </div>
                </div>
                <p className="text-[#787774] text-sm mb-4">
                    一个用于学习区块链原理的最小实现，支持 PoW 共识、Account Model、Ed25519 签名和 HTTP P2P 网络。
                </p>
                <div className="flex gap-2 flex-wrap">
                    <span className="notion-tag bg-[#e7f3ff] text-[#2383e2]">PoW</span>
                    <span className="notion-tag bg-[#dbeddb] text-[#1e7b34]">Account Model</span>
                    <span className="notion-tag bg-[#f3e8ff] text-[#9333ea]">Ed25519</span>
                    <span className="notion-tag bg-[#fef3c7] text-[#d97706]">HTTP P2P</span>
                </div>
            </div>

            {ToastComponent}
        </div>
    );
}
