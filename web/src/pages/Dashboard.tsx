// Dashboard 页面 - 显示节点概览信息
import { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useNodeStore } from '../store/nodeStore';
import { ErrorBanner } from '../components/ErrorBanner';
import { Loading } from '../components/Loading';
import { formatRelativeTime } from '../utils/format';

export default function Dashboard() {
    const { currentNode } = useNodeStore();
    const [height, setHeight] = useState<number>(0);
    const [mempoolCount, setMempoolCount] = useState<number>(0);
    const [peersCount, setPeersCount] = useState<number>(0);
    const [lastUpdate, setLastUpdate] = useState<number>(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // 获取数据
    const fetchData = async () => {
        try {
            const [health, mempool, peers] = await Promise.all([
                api.getHealth(),
                api.getMempool(),
                api.getPeers(),
            ]);
            setHeight(health.height);
            setMempoolCount(mempool.txs?.length || 0);
            setPeersCount(peers.peers?.length || 0);
            setLastUpdate(Math.floor(Date.now() / 1000));
            setError('');
        } catch (err) {
            setError(err instanceof Error ? err.message : '连接节点失败');
        } finally {
            setLoading(false);
        }
    };

    // 初始加载和轮询
    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 2000);
        return () => clearInterval(interval);
    }, [currentNode]);

    if (loading) return <Loading />;

    return (
        <div>
            <h1 className="text-2xl font-bold mb-6">节点概览</h1>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            {/* 统计卡片 */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                <StatCard title="当前节点" value={currentNode} />
                <StatCard title="区块高度" value={height.toString()} highlight />
                <StatCard title="待处理交易" value={mempoolCount.toString()} />
                <StatCard title="连接节点数" value={peersCount.toString()} />
            </div>

            {/* 最后更新时间 */}
            <div className="text-sm text-gray-500">
                最后更新: {lastUpdate ? formatRelativeTime(lastUpdate) : '-'}
            </div>
        </div>
    );
}

// 统计卡片组件
function StatCard({ title, value, highlight = false }: {
    title: string;
    value: string;
    highlight?: boolean;
}) {
    return (
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <div className="text-sm text-gray-400 mb-1">{title}</div>
            <div className={`text-xl font-mono truncate ${highlight ? 'text-blue-400' : 'text-white'}`}>
                {value}
            </div>
        </div>
    );
}
