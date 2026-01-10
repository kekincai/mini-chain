// 区块列表页面
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useNodeStore } from '../store/nodeStore';
import { Block } from '../api/types';
import { ErrorBanner } from '../components/ErrorBanner';
import { Loading } from '../components/Loading';
import { shortHash, formatTimestamp } from '../utils/format';

export default function Blocks() {
    const { currentNode } = useNodeStore();
    const [blocks, setBlocks] = useState<Block[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // 获取区块列表
    const fetchBlocks = async () => {
        try {
            const { blocks } = await api.getChain();
            // 逆序显示（最新在上）
            setBlocks([...blocks].reverse());
            setError('');
        } catch (err) {
            setError(err instanceof Error ? err.message : '获取区块失败');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBlocks();
        const interval = setInterval(fetchBlocks, 5000);
        return () => clearInterval(interval);
    }, [currentNode]);

    if (loading) return <Loading />;

    return (
        <div>
            <h1 className="text-2xl font-bold mb-6">区块列表</h1>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
                <table className="w-full">
                    <thead className="bg-gray-700">
                        <tr>
                            <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">高度</th>
                            <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">哈希</th>
                            <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">交易数</th>
                            <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">时间</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                        {blocks.map((block) => (
                            <tr key={block.hash} className="hover:bg-gray-750">
                                <td className="px-4 py-3">
                                    <Link
                                        to={`/blocks/${block.height}`}
                                        className="text-blue-400 hover:text-blue-300 font-mono"
                                    >
                                        #{block.height}
                                    </Link>
                                </td>
                                <td className="px-4 py-3 font-mono text-sm text-gray-300">
                                    {shortHash(block.hash, 12)}
                                </td>
                                <td className="px-4 py-3 text-gray-300">
                                    {block.txs?.length || 0}
                                </td>
                                <td className="px-4 py-3 text-sm text-gray-400">
                                    {formatTimestamp(block.timestamp)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {blocks.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                        暂无区块
                    </div>
                )}
            </div>
        </div>
    );
}
