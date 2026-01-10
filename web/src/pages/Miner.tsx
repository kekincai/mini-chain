// 挖矿页面
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingButton } from '../components/Loading';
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
                showToast(`挖矿成功！`, 'success');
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
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-800">挖矿</h1>
                <p className="text-slate-500 mt-1">执行工作量证明，生成新区块</p>
            </div>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            <div className="card text-center py-12">
                <div className="text-8xl mb-6">⛏️</div>
                <h2 className="text-xl font-semibold text-slate-800 mb-2">开始挖矿</h2>
                <p className="text-slate-500 mb-8 max-w-md mx-auto">
                    点击下方按钮触发 PoW 计算。节点将从交易池选择交易，寻找有效的 Nonce，生成新区块。
                </p>

                <LoadingButton
                    loading={mining}
                    onClick={handleMine}
                    className="text-lg px-8 py-3"
                >
                    {mining ? '计算中...' : '开始挖矿'}
                </LoadingButton>

                {mining && (
                    <div className="mt-8">
                        <div className="inline-flex items-center gap-3 px-6 py-3 bg-blue-50 text-blue-700 rounded-xl">
                            <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            正在寻找有效 Nonce...
                        </div>
                    </div>
                )}
            </div>

            {/* 挖矿结果 */}
            {result && (
                <div className="card bg-gradient-to-br from-green-50 to-emerald-50 border-green-200">
                    <div className="text-center">
                        <div className="text-6xl mb-4">🎉</div>
                        <h2 className="text-2xl font-bold text-green-700 mb-6">挖矿成功！</h2>
                    </div>

                    <div className="grid md:grid-cols-3 gap-6 mb-6">
                        <div className="text-center p-4 bg-white rounded-xl">
                            <div className="text-sm text-slate-500 mb-1">区块高度</div>
                            <div className="text-2xl font-bold text-slate-800">#{result.height}</div>
                        </div>
                        <div className="text-center p-4 bg-white rounded-xl">
                            <div className="text-sm text-slate-500 mb-1">耗时</div>
                            <div className="text-2xl font-bold text-slate-800">{result.duration} ms</div>
                        </div>
                        <div className="text-center p-4 bg-white rounded-xl">
                            <div className="text-sm text-slate-500 mb-1">奖励</div>
                            <div className="text-2xl font-bold text-green-600">+50</div>
                        </div>
                    </div>

                    <div className="p-4 bg-white rounded-xl mb-6">
                        <div className="text-sm text-slate-500 mb-1">区块哈希</div>
                        <code className="text-sm text-slate-700 break-all">{result.hash}</code>
                    </div>

                    <button
                        onClick={() => navigate(`/blocks/${result.height}`)}
                        className="btn btn-primary w-full"
                    >
                        查看区块详情 →
                    </button>
                </div>
            )}

            {ToastComponent}
        </div>
    );
}
