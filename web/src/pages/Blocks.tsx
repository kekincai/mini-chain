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

    const fetchBlocks = async () => {
        try {
            const { blocks } = await api.getChain();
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
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-800">区块列表</h1>
                <p className="text-slate-500 mt-1">共 {blocks.length} 个区块</p>
            </div>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            <div className="table-container">
                <table className="w-full">
                    <thead>
                        <tr className="border-b border-slate-100">
                            <th className="px-6 py-4 text-left text-sm font-semibold text-slate-600">高度</th>
                            <th className="px-6 py-4 text-left text-sm font-semibold text-slate-600">哈希</th>
                            <th className="px-6 py-4 text-left text-sm font-semibold text-slate-600">交易数</th>
                            <th className="px-6 py-4 text-left text-sm font-semibold text-slate-600">时间</th>
                        </tr>
                    </thead>
                    <tbody>
                        {blocks.map((block, i) => (
                            <tr
                                key={block.hash}
                                className={`border-b border-slate-50 hover:bg-slate-50 transition-colors
                           ${i === 0 ? 'bg-blue-50/50' : ''}`}
                            >
                                <td className="px-6 py-4">
                                    <Link
                                        to={`/blocks/${block.height}`}
                                        className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 font-semibold"
                                    >
                                        <span className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-sm">
                                            {block.height}
                                        </span>
                                        {i === 0 && (
                                            <span className="px-2 py-0.5 bg-blue-500 text-white text-xs rounded-full">
                                                最新
                                            </span>
                                        )}
                                    </Link>
                                </td>
                                <td className="px-6 py-4 font-mono text-sm text-slate-500">
                                    {shortHash(block.hash, 16)}
                                </td>
                                <td className="px-6 py-4">
                                    <span className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded-lg text-sm">
                                        {block.txs?.length || 0} 笔
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-sm text-slate-500">
                                    {formatTimestamp(block.timestamp)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {blocks.length === 0 && (
                    <div className="text-center py-12 text-slate-400">
                        暂无区块
                    </div>
                )}
            </div>
        </div>
    );
}
