// 交易池页面
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useNodeStore } from '../store/nodeStore';
import { Tx } from '../api/types';
import { ErrorBanner } from '../components/ErrorBanner';
import { Loading } from '../components/Loading';
import { shortHash, shortAddress, formatRelativeTime } from '../utils/format';

export default function Mempool() {
    const { currentNode } = useNodeStore();
    const [txs, setTxs] = useState<Tx[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchMempool = async () => {
        try {
            const { txs } = await api.getMempool();
            setTxs(txs || []);
            setError('');
        } catch (err) {
            setError(err instanceof Error ? err.message : '获取交易池失败');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMempool();
        const interval = setInterval(fetchMempool, 2000);
        return () => clearInterval(interval);
    }, [currentNode]);

    if (loading) return <Loading />;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">交易池</h1>
                    <p className="text-slate-500 mt-1">等待打包的交易</p>
                </div>
                <div className="px-4 py-2 bg-amber-50 text-amber-700 rounded-xl font-medium">
                    {txs.length} 笔待确认
                </div>
            </div>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            {txs.length > 0 ? (
                <div className="space-y-3">
                    {txs.map((tx) => (
                        <Link
                            key={tx.id}
                            to={`/tx/${tx.id}`}
                            className="card card-hover block"
                        >
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-xl flex items-center justify-center text-xl">
                                        ⏳
                                    </div>
                                    <div>
                                        <div className="font-mono text-sm text-slate-600">
                                            {shortHash(tx.id || '', 16)}
                                        </div>
                                        <div className="text-sm text-slate-400 mt-1">
                                            {shortAddress(tx.from, 8)} → {shortAddress(tx.to, 8)}
                                        </div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="font-semibold text-lg text-slate-800">{tx.amount}</div>
                                    <div className="text-xs text-slate-400">
                                        Nonce: {tx.nonce} · {formatRelativeTime(tx.timestamp)}
                                    </div>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            ) : (
                <div className="card text-center py-16">
                    <div className="text-6xl mb-4">📭</div>
                    <div className="text-slate-500">交易池为空</div>
                    <p className="text-sm text-slate-400 mt-2">新交易将在这里显示</p>
                </div>
            )}
        </div>
    );
}
