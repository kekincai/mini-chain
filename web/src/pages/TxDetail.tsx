// 交易详情页面
import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api/client';
import { Tx, Block } from '../api/types';
import { ErrorBanner } from '../components/ErrorBanner';
import { Loading } from '../components/Loading';
import { CopyButton } from '../components/CopyButton';
import { formatTimestamp } from '../utils/format';

export default function TxDetail() {
    const { txid } = useParams<{ txid: string }>();
    const [tx, setTx] = useState<Tx | null>(null);
    const [block, setBlock] = useState<Block | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchTx = async () => {
            try {
                const { blocks } = await api.getChain();
                for (const b of blocks) {
                    const found = b.txs?.find((t) => t.id === txid);
                    if (found) {
                        setTx(found);
                        setBlock(b);
                        setLoading(false);
                        return;
                    }
                }

                const { txs } = await api.getMempool();
                const found = txs?.find((t) => t.id === txid);
                if (found) {
                    setTx(found);
                    setBlock(null);
                } else {
                    setError(`交易 ${txid} 不存在`);
                }
            } catch (err) {
                setError(err instanceof Error ? err.message : '获取交易失败');
            } finally {
                setLoading(false);
            }
        };
        fetchTx();
    }, [txid]);

    if (loading) return <Loading />;
    if (!tx) return <ErrorBanner message={error} />;

    const isCoinbase = !tx.from;

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Link to="/blocks" className="text-slate-400 hover:text-slate-600">
                    ← 返回
                </Link>
                <h1 className="text-2xl font-bold text-slate-800">交易详情</h1>
            </div>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            {/* 状态卡片 */}
            <div className="flex gap-3">
                {block ? (
                    <Link
                        to={`/blocks/${block.height}`}
                        className="px-4 py-2 bg-green-50 text-green-700 rounded-xl text-sm font-medium hover:bg-green-100 transition-colors"
                    >
                        ✓ 已确认 · 区块 #{block.height}
                    </Link>
                ) : (
                    <span className="px-4 py-2 bg-amber-50 text-amber-700 rounded-xl text-sm font-medium">
                        ⏳ 待确认
                    </span>
                )}
                {isCoinbase && (
                    <span className="px-4 py-2 bg-purple-50 text-purple-700 rounded-xl text-sm font-medium">
                        🎁 Coinbase 奖励
                    </span>
                )}
            </div>

            {/* 转账信息 */}
            <div className="card">
                <div className="flex items-center justify-between p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl">
                    <div className="text-center">
                        <div className="text-sm text-slate-500 mb-2">发送方</div>
                        <div className="font-mono text-sm bg-white px-4 py-2 rounded-lg shadow-sm">
                            {tx.from || '(系统)'}
                        </div>
                    </div>
                    <div className="flex flex-col items-center">
                        <div className="text-3xl font-bold text-blue-600">{tx.amount}</div>
                        <div className="text-slate-400">→</div>
                    </div>
                    <div className="text-center">
                        <div className="text-sm text-slate-500 mb-2">接收方</div>
                        <div className="font-mono text-sm bg-white px-4 py-2 rounded-lg shadow-sm">
                            {tx.to}
                        </div>
                    </div>
                </div>
            </div>

            {/* 详细信息 */}
            <div className="card">
                <h2 className="text-lg font-semibold text-slate-800 mb-6">详细信息</h2>
                <div className="space-y-4">
                    <InfoRow label="交易 ID" value={tx.id || '-'} mono copyable />
                    <InfoRow label="Nonce" value={tx.nonce.toString()} />
                    <InfoRow label="时间戳" value={formatTimestamp(tx.timestamp)} />
                    {tx.pubKey && <InfoRow label="公钥" value={tx.pubKey} mono copyable />}
                    {tx.sig && <InfoRow label="签名" value={tx.sig} mono copyable />}
                </div>
            </div>

            {/* 原始数据 */}
            <div className="card">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold text-slate-800">原始数据</h2>
                    <CopyButton text={JSON.stringify(tx, null, 2)} />
                </div>
                <pre className="text-sm text-slate-600 bg-slate-50 p-4 rounded-xl overflow-x-auto">
                    {JSON.stringify(tx, null, 2)}
                </pre>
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
        <div className="flex items-start justify-between py-3 border-b border-slate-100 last:border-0">
            <span className="text-slate-500 text-sm">{label}</span>
            <div className="flex items-center gap-2 text-right">
                <span className={`text-slate-800 break-all max-w-md ${mono ? 'font-mono text-xs' : ''}`}>
                    {value}
                </span>
                {copyable && <CopyButton text={value} />}
            </div>
        </div>
    );
}
