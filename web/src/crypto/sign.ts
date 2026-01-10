// 交易签名（与后端 SignBytes 格式一致）
import * as ed from '@noble/ed25519';
import { toBase64, fromBase64, uint64ToBytes, uint32ToBytes, concatBytes } from './encoding';

/**
 * 构造签名字节（必须与后端 SignBytes() 完全一致）
 * 格式: From(变长) + To(变长) + Amount(8) + Nonce(8) + Timestamp(8)
 */
export function buildSignBytes(
    from: string,
    to: string,
    amount: number,
    nonce: number,
    timestamp: number
): Uint8Array {
    const encoder = new TextEncoder();

    // From 地址（带长度前缀）
    const fromBytes = encoder.encode(from);
    const fromLen = uint32ToBytes(fromBytes.length);

    // To 地址（带长度前缀）
    const toBytes = encoder.encode(to);
    const toLen = uint32ToBytes(toBytes.length);

    // Amount, Nonce, Timestamp（固定 8 字节）
    const amountBytes = uint64ToBytes(amount);
    const nonceBytes = uint64ToBytes(nonce);
    const timestampBytes = uint64ToBytes(timestamp);

    return concatBytes(
        fromLen, fromBytes,
        toLen, toBytes,
        amountBytes,
        nonceBytes,
        timestampBytes
    );
}

/**
 * 签名交易
 */
export async function signTx(
    privKeyB64: string,
    from: string,
    to: string,
    amount: number,
    nonce: number,
    timestamp: number
): Promise<string> {
    const signBytes = buildSignBytes(from, to, amount, nonce, timestamp);
    const privKeyBytes = fromBase64(privKeyB64);

    // 使用 ed25519 签名
    const signature = await ed.signAsync(signBytes, privKeyBytes);

    return toBase64(signature);
}

/**
 * 验证签名
 */
export async function verifySignature(
    pubKeyB64: string,
    sigB64: string,
    from: string,
    to: string,
    amount: number,
    nonce: number,
    timestamp: number
): Promise<boolean> {
    try {
        const signBytes = buildSignBytes(from, to, amount, nonce, timestamp);
        const pubKeyBytes = fromBase64(pubKeyB64);
        const sigBytes = fromBase64(sigB64);

        return await ed.verifyAsync(sigBytes, signBytes, pubKeyBytes);
    } catch {
        return false;
    }
}
