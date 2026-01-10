// 挖矿页面 - Notion 风格
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pickaxe, ArrowRight, Loader2 } from 'lucide-react';
import { api } from '../api/client';
import { ErrorBanner } from '../components/ErrorBanner';
import { useToast } from '../components/Toast';

export default function Miner() {
    const navigate = useNavigate();
    const { showToast, ToastComponent } = useToast();

    const [mining, setMining] = useState(false);
    const [error, setError] = useState('');
    const [result, setResult] = useState<{
        hash: string;
        height: number;
        duration: number;
    } | null>(null);

    const handleMine = async () => {
        setMining(true);
        setError('');
        setResult(null);

        const startTime = Date.now();

        try {
            const res = await api.mine(100);
            const duration = Date.now() - startTime;

            if (res.mined) {
                setResult({
                    hash: res.hash || '',
                    height: res.height || 0,
                    duration,
                });
                showToast('挖矿成功！', 'success');
            } else {
                setError(res.error || '挖矿失败');
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : '挖矿请求失败');
        } finally {
            setMining(false);
        }
    };

    return (
        <div>
            <h1 className="text-3xl font-bold text-[#37352f] mb-2">挖矿</h1>
            <p className="text-[#787774] mb-8">执行工作量证明，生成新区块</p>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            <div className="border border-[#e9e9e7] rounded-lg p-8 text-center mb-6">
                <div className="w-16 h-16 bg-[#f7f6f3] rounded-lg flex items-center justify-center mx-auto mb-6">
                    <Pickaxe className="w-8 h-8 text-[#787774]" />
                </div>
                <h2 className="text-xl font-semibold text-[#37352f] mb-2">开始挖矿</h2>
                <p className="text-[#787774] mb-8 max-w-md mx-auto">
                    点击下方按钮触发 PoW 计算。节点将从交易池选择交易，寻找有效的 Nonce，生成新区块。
                </p>

                <button
                    onClick={handleMine}
                    disabled={mining}
                    className={`notion-btn notion-btn-primary px-8 py-3 text-base
                     ${mining ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                    {mining ? (
                        <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            计算中...
                        </>
                    ) : (
                        '开始挖矿'
                    )}
                </button>

                {mining && (
                    <div className="mt-6 text-sm text-[#787774]">
                        正在寻找有效 Nonce...
                    </div>
                )}
            </div>

            {/* 挖矿结果 */}
            {result && (
                <div className="border border-[#e9e9e7] rounded-lg overflow-hidden">
                    <div className="px-6 py-4 bg-[#dbeddb] border-b border-[#c3e0c3]">
                        <h2 className="font-semibold text-[#1e7b34]">🎉 挖矿成功！</h2>
                    </div>

                    <div className="p-6">
                        <div className="grid grid-cols-3 gap-6 mb-6">
                            <div>
                                <div className="text-sm text-[#787774] mb-1">区块高度</div>
                                <div className="text-2xl font-bold text-[#37352f]">#{result.height}</div>
                            </div>
                            <div>
                                <div className="text-sm text-[#787774] mb-1">耗时</div>
                                <div className="text-2xl font-bold text-[#37352f]">{result.duration} ms</div>
                            </div>
                            <div>
                                <div className="text-sm text-[#787774] mb-1">奖励</div>
                                <div className="text-2xl font-bold text-[#1e7b34]">+50</div>
                            </div>
                        </div>

                        <div className="mb-6">
                            <div className="text-sm text-[#787774] mb-1">区块哈希</div>
                            <code className="block text-sm text-[#37352f] bg-[#f7f6f3] px-4 py-3 rounded break-all">
                                {result.hash}
                            </code>
                        </div>

                        <button
                            onClick={() => navigate(`/blocks/${result.height}`)}
                            className="notion-btn notion-btn-secondary w-full"
                        >
                            查看区块详情 <ArrowRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}

            {ToastComponent}
        </div>
    );
}
