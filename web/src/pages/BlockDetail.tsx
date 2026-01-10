// 区块详情页面
import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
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
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Link to="/blocks" className="text-slate-400 hover:text-slate-600">
                    ← 返回
                </Link>
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">区块 #{block.height}</h1>
                    <p className="text-slate-500 mt-1">{formatTimestamp(block.timestamp)}</p>
                </div>
            </div>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            {/* 区块信息 */}
            <div className="card">
                <h2 className="text-lg font-semibold text-slate-800 mb-6">区块信息</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <InfoItem label="高度" value={block.height.toString()} />
                    <InfoItem label="难度" value={block.difficulty.toString()} />
                    <InfoItem label="Nonce" value={block.nonce.toLocaleString()} />
                    <InfoItem label="交易数" value={(block.txs?.length || 0).toString()} />
                    <InfoItem label="哈希" value={block.hash} mono copyable fullWidth />
                    <InfoItem label="前区块哈希" value={block.prevHash} mono copyable fullWidth />
                    {block.merkleRoot && (
                        <InfoItem label="Merkle Root" value={block.merkleRoot} mono fullWidth />
                    )}
                </div>
            </div>

            {/* 交易列表 */}
            <div className="card">
                <h2 className="text-lg font-semibold text-slate-800 mb-6">
                    交易列表 ({block.txs?.length || 0})
                </h2>

                <div className="space-y-3">
                    {block.txs?.map((tx, i) => (
                        <Link
                            key={tx.id || i}
                            to={`/tx/${tx.id}`}
                            className="block p-4 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors"
                        >
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    {tx.from ? (
                                        <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
                                            💸
                                        </div>
                                    ) : (
                                        <div className="w-10 h-10 bg-amber-100 text-amber-600 rounded-xl flex items-center justify-center">
                                            🎁
                                        </div>
                                    )}
                                    <div>
                                        <div className="font-mono text-sm text-slate-600">
                                            {shortHash(tx.id || '', 12)}
                                        </div>
                                        <div className="text-xs text-slate-400 mt-0.5">
                                            {tx.from ? (
                                                <>{shortAddress(tx.from, 6)} → {shortAddress(tx.to, 6)}</>
                                            ) : (
                                                <span className="text-amber-600">Coinbase 奖励</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="font-semibold text-green-600">+{tx.amount}</div>
                                    <div className="text-xs text-slate-400">Nonce: {tx.nonce}</div>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    );
}

// 信息项组件
function InfoItem({ label, value, mono = false, copyable = false, fullWidth = false }: {
    label: string;
    value: string;
    mono?: boolean;
    copyable?: boolean;
    fullWidth?: boolean;
}) {
    return (
        <div className={fullWidth ? 'md:col-span-2' : ''}>
            <div className="text-sm text-slate-500 mb-1">{label}</div>
            <div className="flex items-center gap-2">
                <span className={`text-slate-800 break-all ${mono ? 'font-mono text-sm bg-slate-50 px-3 py-2 rounded-lg' : 'font-semibold'}`}>
                    {value}
                </span>
                {copyable && <CopyButton text={value} />}
            </div>
        </div>
    );
}
