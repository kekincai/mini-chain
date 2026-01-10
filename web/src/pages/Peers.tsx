// 节点列表页面
import { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useNodeStore } from '../store/nodeStore';
import { Peer } from '../api/types';
import { ErrorBanner } from '../components/ErrorBanner';
import { Loading } from '../components/Loading';
import { formatRelativeTime } from '../utils/format';

export default function Peers() {
    const { currentNode } = useNodeStore();
    const [peers, setPeers] = useState<Peer[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchPeers = async () => {
        try {
            const { peers } = await api.getPeers();
            setPeers(peers || []);
            setError('');
        } catch (err) {
            setError(err instanceof Error ? err.message : '获取节点列表失败');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPeers();
        const interval = setInterval(fetchPeers, 5000);
        return () => clearInterval(interval);
    }, [currentNode]);

    if (loading) return <Loading />;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">网络节点</h1>
                    <p className="text-slate-500 mt-1">P2P 网络连接状态</p>
                </div>
                <div className="px-4 py-2 bg-green-50 text-green-700 rounded-xl font-medium">
                    {peers.length} 个节点在线
                </div>
            </div>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            {peers.length > 0 ? (
                <div className="grid gap-4">
                    {peers.map((peer) => (
                        <div key={peer.addr} className="card card-hover">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-green-100 text-green-600 rounded-xl flex items-center justify-center text-xl">
                                        🌐
                                    </div>
                                    <div>
                                        <div className="font-mono text-slate-800">{peer.addr}</div>
                                        <div className="text-sm text-slate-500 mt-0.5">
                                            最后活跃: {formatRelativeTime(peer.lastSeen)}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                                    <span className="text-sm text-green-600">已连接</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="card text-center py-16">
                    <div className="text-6xl mb-4">🔗</div>
                    <div className="text-slate-500">暂无连接的节点</div>
                    <p className="text-sm text-slate-400 mt-2">启动其他节点后将自动发现</p>
                </div>
            )}
        </div>
    );
}
