// Dashboard 页面 - 显示节点概览信息
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useNodeStore } from '../store/nodeStore';
import { Block } from '../api/types';
import { ErrorBanner } from '../components/ErrorBanner';
import { Loading } from '../components/Loading';
import { shortHash, formatRelativeTime } from '../utils/format';

export default function Dashboard() {
    const { currentNode } = useNodeStore();
    const [height, setHeight] = useState<number>(0);
    const [mempoolCount, setMempoolCount] = useState<number>(0);
    const [peersCount, setPeersCount] = useState<number>(0);
    const [recentBlocks, setRecentBlocks] = useState<Block[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // 获取数据
    const fetchData = async () => {
        try {
            const [health, mempool, peers, chain] = await Promise.all([
                api.getHealth(),
                api.getMempool(),
                api.getPeers(),
                api.getChain(),
            ]);
            setHeight(health.height);
            setMempoolCount(mempool.txs?.length || 0);
            setPeersCount(peers.peers?.length || 0);
            setRecentBlocks([...chain.blocks].reverse().slice(0, 5));
            setError('');
        } catch (err) {
            setError(err instanceof Error ? err.message : '连接节点失败');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 3000);
        return () => clearInterval(interval);
    }, [currentNode]);

    if (loading) return <Loading />;

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-800">节点概览</h1>
                <p className="text-slate-500 mt-1">实时监控区块链状态</p>
            </div>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            {/* 统计卡片 */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <StatCard
                    icon="📦"
                    label="区块高度"
                    value={height.toString()}
                    color="blue"
                />
                <StatCard
                    icon="⏳"
                    label="待处理交易"
                    value={mempoolCount.toString()}
                    color="amber"
                />
                <StatCard
                    icon="🌐"
                    label="连接节点"
                    value={peersCount.toString()}
                    color="green"
                />
                <StatCard
                    icon="💰"
                    label="区块奖励"
                    value="50"
                    color="purple"
                />
            </div>

            {/* 最近区块 */}
            <div className="card">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold text-slate-800">最近区块</h2>
                    <Link to="/blocks" className="text-sm text-blue-500 hover:text-blue-600">
                        查看全部 →
                    </Link>
                </div>

                <div className="space-y-3">
                    {recentBlocks.map((block) => (
                        <Link
                            key={block.hash}
                            to={`/blocks/${block.height}`}
                            className="flex items-center justify-between p-4 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors"
                        >
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center font-bold">
                                    #{block.height}
                                </div>
                                <div>
                                    <div className="font-mono text-sm text-slate-600">
                                        {shortHash(block.hash, 16)}
                                    </div>
                                    <div className="text-xs text-slate-400 mt-0.5">
                                        {block.txs?.length || 0} 笔交易
                                    </div>
                                </div>
                            </div>
                            <div className="text-sm text-slate-500">
                                {formatRelativeTime(block.timestamp)}
                            </div>
                        </Link>
                    ))}

                    {recentBlocks.length === 0 && (
                        <div className="text-center py-8 text-slate-400">
                            暂无区块
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// 统计卡片组件
function StatCard({ icon, label, value, color }: {
    icon: string;
    label: string;
    value: string;
    color: 'blue' | 'amber' | 'green' | 'purple';
}) {
    const colors = {
        blue: 'bg-blue-50 text-blue-600',
        amber: 'bg-amber-50 text-amber-600',
        green: 'bg-green-50 text-green-600',
        purple: 'bg-purple-50 text-purple-600',
    };

    return (
        <div className="card card-hover">
            <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl ${colors[color]}`}>
                    {icon}
                </div>
                <div>
                    <div className="text-sm text-slate-500">{label}</div>
                    <div className="text-2xl font-bold text-slate-800">{value}</div>
                </div>
            </div>
        </div>
    );
}
