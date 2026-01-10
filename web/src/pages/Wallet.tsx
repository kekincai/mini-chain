// 钱包页面 - 生成钱包、查看余额、发送交易
import { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useNodeStore } from '../store/nodeStore';
import { useWalletStore } from '../store/walletStore';
import { createWallet, walletFromPrivKey } from '../crypto/wallet';
import { signTx } from '../crypto/sign';
import { Account } from '../api/types';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingButton } from '../components/Loading';
import { CopyButton } from '../components/CopyButton';
import { useToast } from '../components/Toast';

export default function Wallet() {
    const { currentNode } = useNodeStore();
    const { address, pubKey, privKey, setWallet, clearWallet } = useWalletStore();
    const { showToast, ToastComponent } = useToast();

    const [account, setAccount] = useState<Account | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [showPrivKey, setShowPrivKey] = useState(false);

    // 转账表单
    const [toAddress, setToAddress] = useState('');
    const [amount, setAmount] = useState('');
    const [nonce, setNonce] = useState('');
    const [sending, setSending] = useState(false);

    // 导入私钥
    const [importKey, setImportKey] = useState('');
    const [importing, setImporting] = useState(false);

    // 获取账户状态
    const fetchAccount = async () => {
        if (!address) return;
        try {
            const { accounts } = await api.getState();
            const acc = accounts[address];
            setAccount(acc || { balance: 0, nonce: 0 });
            if (acc) {
                setNonce((acc.nonce + 1).toString());
            } else {
                setNonce('1');
            }
        } catch (err) {
            console.error('获取账户状态失败:', err);
        }
    };

    useEffect(() => {
        fetchAccount();
        const interval = setInterval(fetchAccount, 2000);
        return () => clearInterval(interval);
    }, [address, currentNode]);

    const handleCreateWallet = async () => {
        setLoading(true);
        try {
            const wallet = await createWallet();
            setWallet(wallet.address, wallet.pubKey, wallet.privKey);
            showToast('钱包创建成功', 'success');
        } catch (err) {
            setError(err instanceof Error ? err.message : '创建钱包失败');
        } finally {
            setLoading(false);
        }
    };

    const handleImportWallet = async () => {
        if (!importKey.trim()) return;
        setImporting(true);
        try {
            const wallet = await walletFromPrivKey(importKey.trim());
            setWallet(wallet.address, wallet.pubKey, wallet.privKey);
            setImportKey('');
            showToast('钱包导入成功', 'success');
        } catch (err) {
            setError(err instanceof Error ? err.message : '导入钱包失败');
        } finally {
            setImporting(false);
        }
    };

    const handleSendTx = async () => {
        if (!address || !privKey || !pubKey) return;
        if (!toAddress || !amount || !nonce) {
            setError('请填写完整信息');
            return;
        }

        setSending(true);
        setError('');

        try {
            const timestamp = Math.floor(Date.now() / 1000);
            const amountNum = parseInt(amount);
            const nonceNum = parseInt(nonce);

            const sig = await signTx(privKey, address, toAddress, amountNum, nonceNum, timestamp);

            const result = await api.postTx({
                from: address,
                to: toAddress,
                amount: amountNum,
                nonce: nonceNum,
                pubKey: pubKey,
                sig: sig,
                timestamp: timestamp,
            });

            if (result.accepted) {
                showToast(`交易已提交`, 'success');
                setToAddress('');
                setAmount('');
                setNonce((nonceNum + 1).toString());
            } else {
                setError(result.error || '交易被拒绝');
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : '发送交易失败');
        } finally {
            setSending(false);
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-800">钱包</h1>
                <p className="text-slate-500 mt-1">管理您的数字资产</p>
            </div>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            {!address ? (
                // 未创建钱包
                <div className="grid md:grid-cols-2 gap-6">
                    <div className="card text-center py-12">
                        <div className="text-6xl mb-4">🔐</div>
                        <h2 className="text-xl font-semibold text-slate-800 mb-2">创建新钱包</h2>
                        <p className="text-slate-500 mb-6">生成全新的 Ed25519 密钥对</p>
                        <LoadingButton loading={loading} onClick={handleCreateWallet}>
                            生成钱包
                        </LoadingButton>
                    </div>

                    <div className="card">
                        <h2 className="text-xl font-semibold text-slate-800 mb-2">导入钱包</h2>
                        <p className="text-slate-500 mb-6">使用已有的私钥恢复钱包</p>
                        <div className="space-y-4">
                            <input
                                type="password"
                                value={importKey}
                                onChange={(e) => setImportKey(e.target.value)}
                                placeholder="粘贴私钥 (Base64)"
                                className="input"
                            />
                            <LoadingButton
                                loading={importing}
                                onClick={handleImportWallet}
                                className="w-full"
                            >
                                导入
                            </LoadingButton>
                        </div>
                    </div>
                </div>
            ) : (
                // 已有钱包
                <div className="space-y-6">
                    {/* 余额卡片 */}
                    <div className="card bg-gradient-to-br from-blue-500 to-indigo-600 text-white">
                        <div className="flex items-start justify-between">
                            <div>
                                <div className="text-blue-100 text-sm mb-1">可用余额</div>
                                <div className="text-4xl font-bold">{account?.balance ?? 0}</div>
                            </div>
                            <button
                                onClick={clearWallet}
                                className="text-sm text-blue-200 hover:text-white transition-colors"
                            >
                                退出钱包
                            </button>
                        </div>
                        <div className="mt-6 pt-6 border-t border-white/20">
                            <div className="text-blue-100 text-sm mb-1">钱包地址</div>
                            <div className="flex items-center gap-2">
                                <code className="text-sm break-all">{address}</code>
                                <CopyButton text={address} className="bg-white/20 hover:bg-white/30 text-white" />
                            </div>
                        </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                        {/* 钱包信息 */}
                        <div className="card">
                            <h2 className="text-lg font-semibold text-slate-800 mb-4">钱包信息</h2>
                            <div className="space-y-4">
                                <div>
                                    <div className="text-sm text-slate-500 mb-1">当前 Nonce</div>
                                    <div className="font-mono text-lg">{account?.nonce ?? 0}</div>
                                </div>
                                <div>
                                    <div className="text-sm text-slate-500 mb-1">私钥</div>
                                    <div className="flex items-center gap-2">
                                        <code className="text-xs bg-slate-100 px-3 py-2 rounded-lg flex-1 truncate">
                                            {showPrivKey ? privKey : '••••••••••••••••••••••••'}
                                        </code>
                                        <button
                                            onClick={() => setShowPrivKey(!showPrivKey)}
                                            className="btn btn-secondary text-xs"
                                        >
                                            {showPrivKey ? '隐藏' : '显示'}
                                        </button>
                                        {privKey && <CopyButton text={privKey} />}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 转账表单 */}
                        <div className="card">
                            <h2 className="text-lg font-semibold text-slate-800 mb-4">发送交易</h2>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm text-slate-600 mb-1">接收地址</label>
                                    <input
                                        type="text"
                                        value={toAddress}
                                        onChange={(e) => setToAddress(e.target.value)}
                                        placeholder="输入接收方地址"
                                        className="input font-mono text-sm"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm text-slate-600 mb-1">金额</label>
                                        <input
                                            type="number"
                                            value={amount}
                                            onChange={(e) => setAmount(e.target.value)}
                                            placeholder="0"
                                            min="1"
                                            className="input"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm text-slate-600 mb-1">Nonce</label>
                                        <input
                                            type="number"
                                            value={nonce}
                                            onChange={(e) => setNonce(e.target.value)}
                                            placeholder="1"
                                            min="1"
                                            className="input"
                                        />
                                    </div>
                                </div>
                                <LoadingButton
                                    loading={sending}
                                    onClick={handleSendTx}
                                    className="w-full"
                                >
                                    签名并发送
                                </LoadingButton>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {ToastComponent}
        </div>
    );
}
