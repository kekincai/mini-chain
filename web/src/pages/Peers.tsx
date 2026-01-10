// 节点列表 - Notion 风格
import { useState, useEffect } from 'react';
import { Globe } from 'lucide-react';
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
        <div>
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-[#37352f] mb-2">网络节点</h1>
                    <p className="text-[#787774]">P2P 网络连接状态</p>
                </div>
                <div className="notion-tag bg-[#dbeddb] text-[#1e7b34]">
                    {peers.length} 个节点在线
                </div>
            </div>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            {peers.length > 0 ? (
                <div className="border border-[#e9e9e7] rounded-lg">
                    {peers.map((peer, i) => (
                        <div
                            key={peer.addr}
                            className={`flex items-center justify-between px-4 py-4
                         ${i !== peers.length - 1 ? 'border-b border-[#e9e9e7]' : ''}`}
                        >
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 bg-[#f7f6f3] rounded-lg flex items-center justify-center">
                                    <Globe className="w-5 h-5 text-[#787774]" />
                                </div>
                                <div>
                                    <div className="font-mono text-[#37352f]">{peer.addr}</div>
                                    <div className="text-sm text-[#787774] mt-0.5">
                                        最后活跃: {formatRelativeTime(peer.lastSeen)}
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                                <span className="text-sm text-[#1e7b34]">已连接</span>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="border border-[#e9e9e7] rounded-lg py-16 text-center">
                    <div className="text-4xl mb-4">🔗</div>
                    <div className="text-[#37352f] font-medium">暂无连接的节点</div>
                    <p className="text-sm text-[#787774] mt-1">启动其他节点后将自动发现</p>
                </div>
            )}
        </div>
    );
}
