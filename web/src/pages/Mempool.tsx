// 交易池页面
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useNodeStore } from '../store/nodeStore';
import { Tx } from '../api/types';
import { ErrorBanner } from '../components/ErrorBanner';
import { Loading } from '../components/Loading';
import { shortHash, shortAddress, formatTimestamp } from '../utils/format';

export default function Mempool() {
    const { currentNode } = useNodeStore();
    const [txs, setTxs] = useState<Tx[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // 获取交易池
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
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-bold">交易池</h1>
                <span className="text-gray-400">
                    {txs.length} 笔待确认交易
                </span>
            </div>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
                <table className="w-full">
                    <thead className="bg-gray-700">
                        <tr>
                            <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">交易ID</th>
                            <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">发送方</th>
                            <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">接收方</th>
                            <th className="px-4 py-3 text-right text-sm font-medium text-gray-300">金额</th>
                            <th className="px-4 py-3 text-right text-sm font-medium text-gray-300">Nonce</th>
                            <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">时间</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                        {txs.map((tx) => (
                            <tr key={tx.id} className="hover:bg-gray-750">
                                <td className="px-4 py-3 font-mono text-sm">
                                    <Link
                                        to={`/tx/${tx.id}`}
                                        className="text-blue-400 hover:text-blue-300"
                                    >
                                        {shortHash(tx.id || '', 10)}
                                    </Link>
                                </td>
                                <td className="px-4 py-3 font-mono text-sm text-gray-300">
                                    {shortAddress(tx.from, 8)}
                                </td>
                                <td className="px-4 py-3 font-mono text-sm text-gray-300">
                                    {shortAddress(tx.to, 8)}
                                </td>
                                <td className="px-4 py-3 text-right font-mono text-green-400">
                                    {tx.amount}
                                </td>
                                <td className="px-4 py-3 text-right font-mono text-gray-400">
                                    {tx.nonce}
                                </td>
                                <td className="px-4 py-3 text-sm text-gray-400">
                                    {formatTimestamp(tx.timestamp)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {txs.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                        交易池为空
                    </div>
                )}
            </div>
        </div>
    );
}
