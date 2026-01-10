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
import { shortAddress } from '../utils/format';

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
            // 自动填充下一个 nonce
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

    // 生成新钱包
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

    // 导入钱包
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

    // 发送交易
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

            // 签名
            const sig = await signTx(privKey, address, toAddress, amountNum, nonceNum, timestamp);

            // 发送交易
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
                showToast(`交易已提交: ${result.txid?.slice(0, 16)}...`, 'success');
                setToAddress('');
                setAmount('');
                // 更新 nonce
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
        <div>
            <h1 className="text-2xl font-bold mb-6">钱包</h1>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            {!address ? (
                // 未创建钱包
                <div className="space-y-6">
                    <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
                        <h2 className="text-lg font-semibold mb-4">创建新钱包</h2>
                        <LoadingButton loading={loading} onClick={handleCreateWallet}>
                            生成 Ed25519 密钥对
                        </LoadingButton>
                    </div>

                    <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
                        <h2 className="text-lg font-semibold mb-4">导入已有钱包</h2>
                        <div className="flex gap-2">
                            <input
                                type="password"
                                value={importKey}
                                onChange={(e) => setImportKey(e.target.value)}
                                placeholder="粘贴私钥 (Base64)"
                                className="flex-1 bg-gray-700 border border-gray-600 rounded px-3 py-2 
                           focus:outline-none focus:border-blue-500"
                            />
                            <LoadingButton loading={importing} onClick={handleImportWallet}>
                                导入
                            </LoadingButton>
                        </div>
                    </div>
                </div>
            ) : (
                // 已有钱包
                <div className="space-y-6">
                    {/* 钱包信息 */}
                    <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-semibold">钱包信息</h2>
                            <button
                                onClick={clearWallet}
                                className="text-sm text-red-400 hover:text-red-300"
                            >
                                清空钱包
                            </button>
                        </div>

                        <div className="space-y-3">
                            <div>
                                <span className="text-sm text-gray-400">地址</span>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="font-mono text-sm break-all">{address}</span>
                                    <CopyButton text={address} />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <span className="text-sm text-gray-400">余额</span>
                                    <div className="text-2xl font-bold text-green-400">
                                        {account?.balance ?? '-'}
                                    </div>
                                </div>
                                <div>
                                    <span className="text-sm text-gray-400">Nonce</span>
                                    <div className="text-2xl font-mono">
                                        {account?.nonce ?? '-'}
                                    </div>
                                </div>
                            </div>

                            <div>
                                <span className="text-sm text-gray-400">私钥</span>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="font-mono text-sm">
                                        {showPrivKey ? privKey : '••••••••••••••••'}
                                    </span>
                                    <button
                                        onClick={() => setShowPrivKey(!showPrivKey)}
                                        className="text-xs text-blue-400 hover:text-blue-300"
                                    >
                                        {showPrivKey ? '隐藏' : '显示'}
                                    </button>
                                    {privKey && <CopyButton text={privKey} />}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* 转账表单 */}
                    <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
                        <h2 className="text-lg font-semibold mb-4">发送交易</h2>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm text-gray-400 mb-1">接收地址</label>
                                <input
                                    type="text"
                                    value={toAddress}
                                    onChange={(e) => setToAddress(e.target.value)}
                                    placeholder="输入接收方地址"
                                    className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 
                             focus:outline-none focus:border-blue-500 font-mono text-sm"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">金额</label>
                                    <input
                                        type="number"
                                        value={amount}
                                        onChange={(e) => setAmount(e.target.value)}
                                        placeholder="0"
                                        min="1"
                                        className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 
                               focus:outline-none focus:border-blue-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">Nonce</label>
                                    <input
                                        type="number"
                                        value={nonce}
                                        onChange={(e) => setNonce(e.target.value)}
                                        placeholder="1"
                                        min="1"
                                        className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 
                               focus:outline-none focus:border-blue-500"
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
            )}

            {ToastComponent}
        </div>
    );
}
