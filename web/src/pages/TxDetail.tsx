// 交易详情 - Notion 风格
import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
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
        <div>
            <Link to="/blocks" className="inline-flex items-center gap-2 text-sm text-[#787774] hover:text-[#37352f] mb-6">
                <ArrowLeft className="w-4 h-4" /> 返回
            </Link>

            <h1 className="text-3xl font-bold text-[#37352f] mb-4">交易详情</h1>

            {/* 状态标签 */}
            <div className="flex gap-2 mb-8">
                {block ? (
                    <Link
                        to={`/blocks/${block.height}`}
                        className="notion-tag bg-[#dbeddb] text-[#1e7b34] hover:bg-[#cce5cc]"
                    >
                        ✓ 已确认 · 区块 #{block.height}
                    </Link>
                ) : (
                    <span className="notion-tag bg-[#fdecc8] text-[#9a6700]">
                        ⏳ 待确认
                    </span>
                )}
                {isCoinbase && (
                    <span className="notion-tag bg-[#e8deee] text-[#6940a5]">
                        🎁 Coinbase
                    </span>
                )}
            </div>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            {/* 转账可视化 */}
            <div className="border border-[#e9e9e7] rounded-lg p-6 mb-8 bg-[#f7f6f3]">
                <div className="flex items-center justify-between">
                    <div className="flex-1">
                        <div className="text-xs text-[#787774] mb-1">发送方</div>
                        <div className="font-mono text-sm text-[#37352f] bg-white px-3 py-2 rounded border border-[#e9e9e7]">
                            {tx.from || '(系统)'}
                        </div>
                    </div>
                    <div className="px-8 flex flex-col items-center">
                        <div className="text-2xl font-bold text-[#37352f]">{tx.amount}</div>
                        <ArrowRight className="w-5 h-5 text-[#787774] mt-1" />
                    </div>
                    <div className="flex-1">
                        <div className="text-xs text-[#787774] mb-1">接收方</div>
                        <div className="font-mono text-sm text-[#37352f] bg-white px-3 py-2 rounded border border-[#e9e9e7]">
                            {tx.to}
                        </div>
                    </div>
                </div>
            </div>

            {/* 详细信息 */}
            <div className="border border-[#e9e9e7] rounded-lg mb-8">
                <div className="px-4 py-3 border-b border-[#e9e9e7] bg-[#f7f6f3]">
                    <h2 className="font-medium text-[#37352f]">详细信息</h2>
                </div>
                <div className="divide-y divide-[#e9e9e7]">
                    <InfoRow label="交易 ID" value={tx.id || '-'} mono copyable />
                    <InfoRow label="Nonce" value={tx.nonce.toString()} />
                    <InfoRow label="时间戳" value={formatTimestamp(tx.timestamp)} />
                    {tx.pubKey && <InfoRow label="公钥" value={tx.pubKey} mono copyable />}
                    {tx.sig && <InfoRow label="签名" value={tx.sig} mono copyable />}
                </div>
            </div>

            {/* 原始数据 */}
            <div className="border border-[#e9e9e7] rounded-lg">
                <div className="px-4 py-3 border-b border-[#e9e9e7] bg-[#f7f6f3] flex items-center justify-between">
                    <h2 className="font-medium text-[#37352f]">原始数据</h2>
                    <CopyButton text={JSON.stringify(tx, null, 2)} />
                </div>
                <pre className="p-4 text-sm text-[#37352f] overflow-x-auto font-mono">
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
        <div className="flex items-start justify-between px-4 py-3">
            <span className="text-sm text-[#787774] w-24 flex-shrink-0">{label}</span>
            <div className="flex items-center gap-2 flex-1 justify-end">
                <span className={`text-[#37352f] text-right break-all ${mono ? 'font-mono text-xs' : ''}`}>
                    {value}
                </span>
                {copyable && <CopyButton text={value} />}
            </div>
        </div>
    );
}
