// Dashboard - Notion 风格
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Box, Clock, Globe, Coins, ArrowRight } from 'lucide-react';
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
        <div>
            <h1 className="text-3xl font-bold text-[#37352f] mb-2">概览</h1>
            <p className="text-[#787774] mb-8">实时监控区块链状态</p>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            {/* 统计卡片 */}
            <div className="grid grid-cols-4 gap-4 mb-10">
                <StatCard icon={Box} label="区块高度" value={height} />
                <StatCard icon={Clock} label="待处理交易" value={mempoolCount} />
                <StatCard icon={Globe} label="连接节点" value={peersCount} />
                <StatCard icon={Coins} label="区块奖励" value={50} />
            </div>

            {/* 最近区块 */}
            <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-[#37352f]">最近区块</h2>
                <Link
                    to="/blocks"
                    className="text-sm text-[#787774] hover:text-[#37352f] flex items-center gap-1"
                >
                    查看全部 <ArrowRight className="w-3 h-3" />
                </Link>
            </div>

            <div className="border border-[#e9e9e7] rounded-lg overflow-hidden">
                {recentBlocks.map((block, i) => (
                    <Link
                        key={block.hash}
                        to={`/blocks/${block.height}`}
                        className={`flex items-center justify-between px-4 py-3 notion-row
                       ${i !== recentBlocks.length - 1 ? 'border-b border-[#e9e9e7]' : ''}`}
                    >
                        <div className="flex items-center gap-4">
                            <div className="w-8 h-8 bg-[#f7f6f3] rounded flex items-center justify-center text-sm font-medium text-[#37352f]">
                                {block.height}
                            </div>
                            <div>
                                <div className="font-mono text-sm text-[#37352f]">
                                    {shortHash(block.hash, 16)}
                                </div>
                                <div className="text-xs text-[#787774] mt-0.5">
                                    {block.txs?.length || 0} 笔交易
                                </div>
                            </div>
                        </div>
                        <span className="text-sm text-[#787774]">
                            {formatRelativeTime(block.timestamp)}
                        </span>
                    </Link>
                ))}

                {recentBlocks.length === 0 && (
                    <div className="text-center py-10 text-[#787774]">
                        暂无区块
                    </div>
                )}
            </div>
        </div>
    );
}

function StatCard({ icon: Icon, label, value }: {
    icon: React.ElementType;
    label: string;
    value: number;
}) {
    return (
        <div className="border border-[#e9e9e7] rounded-lg p-4">
            <div className="flex items-center gap-2 text-[#787774] mb-2">
                <Icon className="w-4 h-4" strokeWidth={1.5} />
                <span className="text-sm">{label}</span>
            </div>
            <div className="text-2xl font-semibold text-[#37352f]">{value}</div>
        </div>
    );
}
