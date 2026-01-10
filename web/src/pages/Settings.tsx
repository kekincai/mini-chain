// 设置页面 - 节点管理
import { useState } from 'react';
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
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-800">设置</h1>
                <p className="text-slate-500 mt-1">管理节点连接和应用配置</p>
            </div>

            {/* 节点管理 */}
            <div className="card">
                <h2 className="text-lg font-semibold text-slate-800 mb-6">节点管理</h2>

                {/* 添加节点 */}
                <div className="flex gap-3 mb-6">
                    <input
                        type="text"
                        value={newNode}
                        onChange={(e) => setNewNode(e.target.value)}
                        placeholder="http://127.0.0.1:8004"
                        className="input flex-1"
                        onKeyDown={(e) => e.key === 'Enter' && handleAddNode()}
                    />
                    <button onClick={handleAddNode} className="btn btn-primary">
                        添加节点
                    </button>
                </div>

                {/* 节点列表 */}
                <div className="space-y-3">
                    {nodes.map((node) => (
                        <div
                            key={node}
                            className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all
                          ${node === currentNode
                                    ? 'bg-blue-50 border-blue-200'
                                    : 'bg-slate-50 border-transparent hover:border-slate-200'
                                }`}
                        >
                            <label className="flex items-center gap-4 cursor-pointer flex-1">
                                <input
                                    type="radio"
                                    name="currentNode"
                                    checked={node === currentNode}
                                    onChange={() => setCurrentNode(node)}
                                    className="w-4 h-4 text-blue-600"
                                />
                                <div>
                                    <div className="font-mono text-slate-700">{node}</div>
                                    {node === currentNode && (
                                        <span className="text-xs text-blue-600">当前连接</span>
                                    )}
                                </div>
                            </label>
                            <button
                                onClick={() => handleRemoveNode(node)}
                                className="btn btn-danger text-sm"
                            >
                                删除
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            {/* 关于 */}
            <div className="card">
                <h2 className="text-lg font-semibold text-slate-800 mb-4">关于</h2>
                <div className="space-y-4">
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white text-3xl shadow-lg">
                            ⛓
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-slate-800">Mini-Chain</h3>
                            <p className="text-slate-500">区块链浏览器 v1.0</p>
                        </div>
                    </div>
                    <p className="text-slate-600">
                        一个用于学习区块链原理的最小实现，支持 PoW 共识、Account Model、Ed25519 签名和 HTTP P2P 网络。
                    </p>
                    <div className="flex gap-2 flex-wrap">
                        <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm">PoW</span>
                        <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm">Account Model</span>
                        <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm">Ed25519</span>
                        <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-sm">HTTP P2P</span>
                    </div>
                </div>
            </div>

            {ToastComponent}
        </div>
    );
}
