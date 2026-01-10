// 钱包状态管理
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface WalletState {
    // 地址（公钥 base64）
    address: string | null;
    // 公钥 base64
    pubKey: string | null;
    // 私钥 base64（仅存本地）
    privKey: string | null;
    // 设置钱包
    setWallet: (address: string, pubKey: string, privKey: string) => void;
    // 清空钱包
    clearWallet: () => void;
}

export const useWalletStore = create<WalletState>()(
    persist(
        (set) => ({
            address: null,
            pubKey: null,
            privKey: null,

            setWallet: (address: string, pubKey: string, privKey: string) => {
                set({ address, pubKey, privKey });
            },

            clearWallet: () => {
                set({ address: null, pubKey: null, privKey: null });
            },
        }),
        {
            name: 'wallet-storage',
        }
    )
);
