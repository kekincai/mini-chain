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

    // 开始挖矿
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
                showToast(`挖矿成功！区块 #${res.height}`, 'success');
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
            <h1 className="text-2xl font-bold mb-6">挖矿</h1>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
                <p className="text-gray-400 mb-6">
                    点击下方按钮触发挖矿。节点将从交易池选择交易，执行 PoW 计算，生成新区块。
                </p>

                <LoadingButton
                    loading={mining}
                    onClick={handleMine}
                    className="w-full text-lg py-3"
                >
                    {mining ? '挖矿中...' : '⛏️ 开始挖矿'}
                </LoadingButton>

                {mining && (
                    <div className="mt-4 text-center text-gray-400">
                        <div className="animate-pulse">正在寻找有效 nonce...</div>
                    </div>
                )}
            </div>

            {/* 挖矿结果 */}
            {result && (
                <div className="mt-6 bg-green-900/30 border border-green-700 rounded-lg p-6">
                    <h2 className="text-lg font-semibold text-green-400 mb-4">🎉 挖矿成功！</h2>

                    <div className="space-y-3">
                        <div>
                            <span className="text-sm text-gray-400">区块高度</span>
                            <div className="text-xl font-bold">#{result.height}</div>
                        </div>

                        <div>
                            <span className="text-sm text-gray-400">区块哈希</span>
                            <div className="font-mono text-sm break-all text-gray-200">
                                {result.hash}
                            </div>
                        </div>

                        <div>
                            <span className="text-sm text-gray-400">耗时</span>
                            <div className="text-lg">{result.duration} ms</div>
                        </div>
                    </div>

                    <button
                        onClick={() => navigate(`/blocks/${result.height}`)}
                        className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded transition-colors"
                    >
                        查看区块详情
                    </button>
                </div>
            )}

            {ToastComponent}
        </div>
    );
}
