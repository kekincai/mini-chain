// 区块列表 - Notion 风格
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
        <div>
            <h1 className="text-3xl font-bold text-[#37352f] mb-2">区块</h1>
            <p className="text-[#787774] mb-8">共 {blocks.length} 个区块</p>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            <div className="border border-[#e9e9e7] rounded-lg overflow-hidden">
                {/* 表头 */}
                <div className="grid grid-cols-12 gap-4 px-4 py-2 bg-[#f7f6f3] text-xs font-medium text-[#787774] uppercase tracking-wide">
                    <div className="col-span-2">高度</div>
                    <div className="col-span-5">哈希</div>
                    <div className="col-span-2">交易数</div>
                    <div className="col-span-3">时间</div>
                </div>

                {/* 数据行 */}
                {blocks.map((block, i) => (
                    <Link
                        key={block.hash}
                        to={`/blocks/${block.height}`}
                        className={`grid grid-cols-12 gap-4 px-4 py-3 items-center notion-row
                       ${i !== blocks.length - 1 ? 'border-b border-[#e9e9e7]' : ''}`}
                    >
                        <div className="col-span-2 flex items-center gap-2">
                            <span className="font-medium text-[#37352f]">#{block.height}</span>
                            {i === 0 && (
                                <span className="notion-tag bg-[#e7f3ff] text-[#2383e2]">最新</span>
                            )}
                        </div>
                        <div className="col-span-5 font-mono text-sm text-[#787774]">
                            {shortHash(block.hash, 20)}
                        </div>
                        <div className="col-span-2 text-[#37352f]">
                            {block.txs?.length || 0}
                        </div>
                        <div className="col-span-3 text-sm text-[#787774]">
                            {formatTimestamp(block.timestamp)}
                        </div>
                    </Link>
                ))}

                {blocks.length === 0 && (
                    <div className="text-center py-12 text-[#787774]">
                        暂无区块
                    </div>
                )}
            </div>
        </div>
    );
}
