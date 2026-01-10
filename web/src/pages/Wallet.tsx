// 钱包页面 - Notion 风格
import { useState, useEffect } from 'react';
import { Plus, Import, Eye, EyeOff, Send } from 'lucide-react';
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

    const [toAddress, setToAddress] = useState('');
    const [amount, setAmount] = useState('');
    const [nonce, setNonce] = useState('');
    const [sending, setSending] = useState(false);

    const [importKey, setImportKey] = useState('');
    const [importing, setImporting] = useState(false);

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
                showToast('交易已提交', 'success');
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
        <div>
            <h1 className="text-3xl font-bold text-[#37352f] mb-2">钱包</h1>
            <p className="text-[#787774] mb-8">管理您的数字资产</p>

            <ErrorBanner message={error} onDismiss={() => setError('')} />

            {!address ? (
                <div className="grid md:grid-cols-2 gap-6">
                    {/* 创建钱包 */}
                    <div className="border border-[#e9e9e7] rounded-lg p-6">
                        <div className="w-12 h-12 bg-[#f7f6f3] rounded-lg flex items-center justify-center mb-4">
                            <Plus className="w-6 h-6 text-[#787774]" />
                        </div>
                        <h2 className="text-lg font-semibold text-[#37352f] mb-2">创建新钱包</h2>
                        <p className="text-sm text-[#787774] mb-6">生成全新的 Ed25519 密钥对</p>
                        <LoadingButton loading={loading} onClick={handleCreateWallet}>
                            生成钱包
                        </LoadingButton>
                    </div>

                    {/* 导入钱包 */}
                    <div className="border border-[#e9e9e7] rounded-lg p-6">
                        <div className="w-12 h-12 bg-[#f7f6f3] rounded-lg flex items-center justify-center mb-4">
                            <Import className="w-6 h-6 text-[#787774]" />
                        </div>
                        <h2 className="text-lg font-semibold text-[#37352f] mb-2">导入钱包</h2>
                        <p className="text-sm text-[#787774] mb-4">使用已有的私钥恢复</p>
                        <input
                            type="password"
                            value={importKey}
                            onChange={(e) => setImportKey(e.target.value)}
                            placeholder="粘贴私钥 (Base64)"
                            className="notion-input mb-3"
                        />
                        <LoadingButton loading={importing} onClick={handleImportWallet} className="w-full">
                            导入
                        </LoadingButton>
                    </div>
                </div>
            ) : (
                <div className="space-y-6">
                    {/* 余额卡片 */}
                    <div className="border border-[#e9e9e7] rounded-lg p-6 bg-[#f7f6f3]">
                        <div className="flex items-start justify-between mb-6">
                            <div>
                                <div className="text-sm text-[#787774] mb-1">可用余额</div>
                                <div className="text-4xl font-bold text-[#37352f]">{account?.balance ?? 0}</div>
                            </div>
                            <button
                                onClick={clearWallet}
                                className="notion-btn notion-btn-danger"
                            >
                                退出钱包
                            </button>
                        </div>
                        <div>
                            <div className="text-sm text-[#787774] mb-1">钱包地址</div>
                            <div className="flex items-center gap-2">
                                <code className="text-sm text-[#37352f] bg-white px-3 py-2 rounded border border-[#e9e9e7] flex-1 break-all">
                                    {address}
                                </code>
                                <CopyButton text={address} />
                            </div>
                        </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                        {/* 钱包信息 */}
                        <div className="border border-[#e9e9e7] rounded-lg p-6">
                            <h2 className="font-semibold text-[#37352f] mb-4">钱包信息</h2>
                            <div className="space-y-4">
                                <div>
                                    <div className="text-sm text-[#787774] mb-1">当前 Nonce</div>
                                    <div className="font-mono text-lg text-[#37352f]">{account?.nonce ?? 0}</div>
                                </div>
                                <div>
                                    <div className="text-sm text-[#787774] mb-1">私钥</div>
                                    <div className="flex items-center gap-2">
                                        <code className="text-xs bg-[#f7f6f3] px-3 py-2 rounded flex-1 truncate text-[#37352f]">
                                            {showPrivKey ? privKey : '••••••••••••••••••••••••'}
                                        </code>
                                        <button
                                            onClick={() => setShowPrivKey(!showPrivKey)}
                                            className="notion-btn notion-btn-ghost p-2"
                                        >
                                            {showPrivKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                        {privKey && <CopyButton text={privKey} />}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 发送交易 */}
                        <div className="border border-[#e9e9e7] rounded-lg p-6">
                            <h2 className="font-semibold text-[#37352f] mb-4">发送交易</h2>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm text-[#787774] mb-1">接收地址</label>
                                    <input
                                        type="text"
                                        value={toAddress}
                                        onChange={(e) => setToAddress(e.target.value)}
                                        placeholder="输入接收方地址"
                                        className="notion-input font-mono text-sm"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-sm text-[#787774] mb-1">金额</label>
                                        <input
                                            type="number"
                                            value={amount}
                                            onChange={(e) => setAmount(e.target.value)}
                                            placeholder="0"
                                            min="1"
                                            className="notion-input"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm text-[#787774] mb-1">Nonce</label>
                                        <input
                                            type="number"
                                            value={nonce}
                                            onChange={(e) => setNonce(e.target.value)}
                                            placeholder="1"
                                            min="1"
                                            className="notion-input"
                                        />
                                    </div>
                                </div>
                                <LoadingButton loading={sending} onClick={handleSendTx} className="w-full">
                                    <Send className="w-4 h-4" /> 签名并发送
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
