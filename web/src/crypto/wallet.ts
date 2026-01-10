// Ed25519 钱包生成（使用 @noble/ed25519）
import * as ed from '@noble/ed25519';
import { toBase64, fromBase64 } from './encoding';

// 生成新钱包
export async function createWallet(): Promise<{
    address: string;
    pubKey: string;
    privKey: string;
}> {
    // 生成私钥（32 bytes）
    const privKeyBytes = ed.utils.randomPrivateKey();

    // 从私钥派生公钥（32 bytes）
    const pubKeyBytes = await ed.getPublicKeyAsync(privKeyBytes);

    // 地址 = 公钥的 base64
    const address = toBase64(pubKeyBytes);
    const pubKey = toBase64(pubKeyBytes);
    const privKey = toBase64(privKeyBytes);

    return { address, pubKey, privKey };
}

// 从私钥恢复钱包
export async function walletFromPrivKey(privKeyB64: string): Promise<{
    address: string;
    pubKey: string;
    privKey: string;
}> {
    const privKeyBytes = fromBase64(privKeyB64);
    const pubKeyBytes = await ed.getPublicKeyAsync(privKeyBytes);

    const address = toBase64(pubKeyBytes);
    const pubKey = toBase64(pubKeyBytes);

    return { address, pubKey, privKey: privKeyB64 };
}

// 获取公钥字节
export function getPubKeyBytes(pubKeyB64: string): Uint8Array {
    return fromBase64(pubKeyB64);
}

// 获取私钥字节
export function getPrivKeyBytes(privKeyB64: string): Uint8Array {
    return fromBase64(privKeyB64);
}
