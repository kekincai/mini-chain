// 区块详情 - Notion 风格
import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Gift, ArrowRight } from 'lucide-react';
import { api } from '../api/client';
import { Block } from '../api/types';
import { ErrorBanner } from '../components/ErrorBanner';
import { Loading } from '../components/Loading';
import { CopyButton } from '../components/CopyButton';
import { shortHash, shortAddress, formatTimestamp } from '../utils/format';

export default function BlockDetail() {
    const { height } = useParams<{ height: string }>();
    const [block, setBlock] = useState<Block | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchBlock = async () => {
            try {
                const { blocks } = await api.getChain();
                const h = parseInt(height || '0');
                const found = blocks.find((b) => b.height === h);
                if (found) {
                    setBlock(found);
                    setError('');
                } else {
                    setError(`区块 #${height} 不存在`);
                }
            } catch (err) {
                setError(err instanceof Error ? err.message : '获取区块失败');
            } finally {
                setLoading(false);
            }
        };
        fetchBlock();
    }, [height]);

    if (loading) return <Loading />;
    if (!block) return <ErrorBanner message={error} />;

    return (
        <div>
            <Link to="/blocks" className="inline-flex items-center gap-2 text-sm text-[#787774] hover:text-[#37352f] mb-6">
                <ArrowLeft className="w-4 h-4" /> 返回区块列表
            </Link>

            <h1 className="text-3xl font-bold text-[#37352f] mb-2">区块 #{block.height}</h1>
            <p className="text-[#787774] mb-8">{formatTimestamp(block.timestamp)}</p>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            {/* 区块信息 */}
            <div className="border border-[#e9e9e7] rounded-lg mb-8">
                <div className="px-4 py-3 border-b border-[#e9e9e7] bg-[#f7f6f3]">
                    <h2 className="font-medium text-[#37352f]">区块信息</h2>
                </div>
                <div className="divide-y divide-[#e9e9e7]">
                    <InfoRow label="高度" value={block.height.toString()} />
                    <InfoRow label="难度" value={block.difficulty.toString()} />
                    <InfoRow label="Nonce" value={block.nonce.toLocaleString()} />
                    <InfoRow label="交易数" value={(block.txs?.length || 0).toString()} />
                    <InfoRow label="哈希" value={block.hash} mono copyable />
                    <InfoRow label="前区块哈希" value={block.prevHash} mono copyable />
                    {block.merkleRoot && (
                        <InfoRow label="Merkle Root" value={block.merkleRoot} mono />
                    )}
                </div>
            </div>

            {/* 交易列表 */}
            <div className="border border-[#e9e9e7] rounded-lg">
                <div className="px-4 py-3 border-b border-[#e9e9e7] bg-[#f7f6f3]">
                    <h2 className="font-medium text-[#37352f]">交易列表 ({block.txs?.length || 0})</h2>
                </div>

                {block.txs?.map((tx, i) => (
                    <Link
                        key={tx.id || i}
                        to={`/tx/${tx.id}`}
                        className={`flex items-center justify-between px-4 py-3 notion-row
                       ${i !== (block.txs?.length || 0) - 1 ? 'border-b border-[#e9e9e7]' : ''}`}
                    >
                        <div className="flex items-center gap-3">
                            {tx.from ? (
                                <div className="w-8 h-8 bg-[#f7f6f3] rounded flex items-center justify-center">
                                    <ArrowRight className="w-4 h-4 text-[#787774]" />
                                </div>
                            ) : (
                                <div className="w-8 h-8 bg-[#fdecc8] rounded flex items-center justify-center">
                                    <Gift className="w-4 h-4 text-[#9a6700]" />
                                </div>
                            )}
                            <div>
                                <div className="font-mono text-sm text-[#37352f]">
                                    {shortHash(tx.id || '', 16)}
                                </div>
                                <div className="text-xs text-[#787774] mt-0.5">
                                    {tx.from ? (
                                        <>{shortAddress(tx.from, 8)} → {shortAddress(tx.to, 8)}</>
                                    ) : (
                                        <span className="text-[#9a6700]">Coinbase 奖励</span>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="text-right">
                            <div className="font-medium text-[#37352f]">{tx.amount}</div>
                            <div className="text-xs text-[#787774]">Nonce: {tx.nonce}</div>
                        </div>
                    </Link>
                ))}
            </div>
        </div>
    );
}

function InfoRow({ label, value, mono = false, copyable = false }: {
    label: string;
    value: string;
    mono?: boolean;
    copyable?: boolean;
}) {
    return (
        <div className="flex items-start justify-between px-4 py-3">
            <span className="text-sm text-[#787774] w-32 flex-shrink-0">{label}</span>
            <div className="flex items-center gap-2 flex-1 justify-end">
                <span className={`text-[#37352f] text-right break-all ${mono ? 'font-mono text-sm' : ''}`}>
                    {value}
                </span>
                {copyable && <CopyButton text={value} />}
            </div>
        </div>
    );
}
