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
        <div>
            <h1 className="text-2xl font-bold mb-6">区块 #{block.height}</h1>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            {/* 区块信息 */}
            <div className="bg-gray-800 rounded-lg border border-gray-700 p-4 mb-6">
                <h2 className="text-lg font-semibold mb-4 text-gray-200">区块信息</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <InfoRow label="高度" value={block.height.toString()} />
                    <InfoRow label="时间" value={formatTimestamp(block.timestamp)} />
                    <InfoRow label="难度" value={block.difficulty.toString()} />
                    <InfoRow label="Nonce" value={block.nonce.toString()} />
                    <InfoRow label="哈希" value={block.hash} mono copyable />
                    <InfoRow label="前区块哈希" value={block.prevHash} mono copyable />
                    <InfoRow label="Merkle Root" value={block.merkleRoot || '-'} mono />
                    <InfoRow label="交易数" value={(block.txs?.length || 0).toString()} />
                </div>
            </div>

            {/* 交易列表 */}
            <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
                <h2 className="text-lg font-semibold p-4 border-b border-gray-700 text-gray-200">
                    交易列表 ({block.txs?.length || 0})
                </h2>
                <table className="w-full">
                    <thead className="bg-gray-700">
                        <tr>
                            <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">交易ID</th>
                            <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">发送方</th>
                            <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">接收方</th>
                            <th className="px-4 py-3 text-right text-sm font-medium text-gray-300">金额</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                        {block.txs?.map((tx, i) => (
                            <tr key={tx.id || i} className="hover:bg-gray-750">
                                <td className="px-4 py-3 font-mono text-sm">
                                    <Link
                                        to={`/tx/${tx.id}`}
                                        className="text-blue-400 hover:text-blue-300"
                                    >
                                        {shortHash(tx.id || '', 10)}
                                    </Link>
                                </td>
                                <td className="px-4 py-3 font-mono text-sm text-gray-300">
                                    {tx.from ? shortAddress(tx.from, 8) : <span className="text-yellow-500">Coinbase</span>}
                                </td>
                                <td className="px-4 py-3 font-mono text-sm text-gray-300">
                                    {shortAddress(tx.to, 8)}
                                </td>
                                <td className="px-4 py-3 text-right font-mono text-green-400">
                                    {tx.amount}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

// 信息行组件
function InfoRow({ label, value, mono = false, copyable = false }: {
    label: string;
    value: string;
    mono?: boolean;
    copyable?: boolean;
}) {
    return (
        <div className="flex flex-col">
            <span className="text-sm text-gray-400 mb-1">{label}</span>
            <div className="flex items-center gap-2">
                <span className={`text-gray-200 break-all ${mono ? 'font-mono text-sm' : ''}`}>
                    {value}
                </span>
                {copyable && value && value !== '-' && <CopyButton text={value} />}
            </div>
        </div>
    );
}
