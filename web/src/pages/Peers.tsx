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

    // 获取 peers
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
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-bold">连接节点</h1>
                <span className="text-gray-400">
                    {peers.length} 个节点
                </span>
            </div>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
                <table className="w-full">
                    <thead className="bg-gray-700">
                        <tr>
                            <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">地址</th>
                            <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">最后活跃</th>
                            <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">状态</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                        {peers.map((peer) => (
                            <tr key={peer.addr} className="hover:bg-gray-750">
                                <td className="px-4 py-3 font-mono text-sm text-gray-200">
                                    {peer.addr}
                                </td>
                                <td className="px-4 py-3 text-sm text-gray-400">
                                    {formatRelativeTime(peer.lastSeen)}
                                </td>
                                <td className="px-4 py-3">
                                    <span className="px-2 py-1 bg-green-600/20 text-green-400 rounded text-xs">
                                        已连接
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {peers.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                        暂无连接的节点
                    </div>
                )}
            </div>
        </div>
    );
}
