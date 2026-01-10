// 交易详情页面
import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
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
                // 先从链上找
                const { blocks } = await api.getChain();
                for (const b of blocks) {
                    const found = b.txs?.find((t) => t.id === txid);
                    if (found) {
                        setTx(found);
                        setBlock(b);
                        setError('');
                        setLoading(false);
                        return;
                    }
                }

                // 再从 mempool 找
                const { txs } = await api.getMempool();
                const found = txs?.find((t) => t.id === txid);
                if (found) {
                    setTx(found);
                    setBlock(null);
                    setError('');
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
        <div>
            <h1 className="text-2xl font-bold mb-6">交易详情</h1>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            {/* 状态标签 */}
            <div className="mb-4">
                {block ? (
                    <span className="px-3 py-1 bg-green-600 text-white rounded text-sm">
                        已确认 (区块 #{block.height})
                    </span>
                ) : (
                    <span className="px-3 py-1 bg-yellow-600 text-white rounded text-sm">
                        待确认
                    </span>
                )}
                {isCoinbase && (
                    <span className="ml-2 px-3 py-1 bg-purple-600 text-white rounded text-sm">
                        Coinbase
                    </span>
                )}
            </div>

            {/* 交易信息 */}
            <div className="bg-gray-800 rounded-lg border border-gray-700 p-4 mb-6">
                <div className="grid grid-cols-1 gap-4">
                    <InfoRow label="交易ID" value={tx.id || '-'} mono copyable />
                    <InfoRow label="发送方" value={tx.from || '(Coinbase)'} mono copyable={!!tx.from} />
                    <InfoRow label="接收方" value={tx.to} mono copyable />
                    <InfoRow label="金额" value={tx.amount.toString()} highlight />
                    <InfoRow label="Nonce" value={tx.nonce.toString()} />
                    <InfoRow label="时间戳" value={formatTimestamp(tx.timestamp)} />
                    {tx.pubKey && <InfoRow label="公钥" value={tx.pubKey} mono copyable />}
                    {tx.sig && <InfoRow label="签名" value={tx.sig} mono copyable />}
                </div>
            </div>

            {/* 复制完整 JSON */}
            <div className="bg-gray-800 rounded-lg border border-gray-700 p-4">
                <div className="flex items-center justify-between mb-2">
                    <span className="text-gray-400">原始数据</span>
                    <CopyButton text={JSON.stringify(tx, null, 2)} />
                </div>
                <pre className="text-sm text-gray-300 overflow-x-auto">
                    {JSON.stringify(tx, null, 2)}
                </pre>
            </div>
        </div>
    );
}

// 信息行组件
function InfoRow({ label, value, mono = false, copyable = false, highlight = false }: {
    label: string;
    value: string;
    mono?: boolean;
    copyable?: boolean;
    highlight?: boolean;
}) {
    return (
        <div className="flex flex-col">
            <span className="text-sm text-gray-400 mb-1">{label}</span>
            <div className="flex items-center gap-2">
                <span className={`break-all ${mono ? 'font-mono text-sm' : ''} ${highlight ? 'text-green-400 text-lg' : 'text-gray-200'}`}>
                    {value}
                </span>
                {copyable && value && <CopyButton text={value} />}
            </div>
        </div>
    );
}
