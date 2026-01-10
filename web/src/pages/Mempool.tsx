// 交易池 - Notion 风格
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Inbox } from 'lucide-react';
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
        <div>
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-[#37352f] mb-2">交易池</h1>
                    <p className="text-[#787774]">等待打包的交易</p>
                </div>
                <div className="notion-tag bg-[#fdecc8] text-[#9a6700]">
                    {txs.length} 笔待确认
                </div>
            </div>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            {txs.length > 0 ? (
                <div className="border border-[#e9e9e7] rounded-lg">
                    {txs.map((tx, i) => (
                        <Link
                            key={tx.id}
                            to={`/tx/${tx.id}`}
                            className={`flex items-center justify-between px-4 py-4 notion-row
                         ${i !== txs.length - 1 ? 'border-b border-[#e9e9e7]' : ''}`}
                        >
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 bg-[#fdecc8] rounded flex items-center justify-center">
                                    <Clock className="w-5 h-5 text-[#9a6700]" />
                                </div>
                                <div>
                                    <div className="font-mono text-sm text-[#37352f]">
                                        {shortHash(tx.id || '', 20)}
                                    </div>
                                    <div className="text-sm text-[#787774] mt-1">
                                        {shortAddress(tx.from, 10)} → {shortAddress(tx.to, 10)}
                                    </div>
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="font-semibold text-[#37352f]">{tx.amount}</div>
                                <div className="text-xs text-[#787774] mt-1">
                                    Nonce: {tx.nonce} · {formatRelativeTime(tx.timestamp)}
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            ) : (
                <div className="border border-[#e9e9e7] rounded-lg py-16 text-center">
                    <div className="w-12 h-12 bg-[#f7f6f3] rounded-lg flex items-center justify-center mx-auto mb-4">
                        <Inbox className="w-6 h-6 text-[#787774]" />
                    </div>
                    <div className="text-[#37352f] font-medium">交易池为空</div>
                    <p className="text-sm text-[#787774] mt-1">新交易将在这里显示</p>
                </div>
            )}
        </div>
    );
}
