// Base64 编解码工具

// Uint8Array 转 Base64
export function toBase64(bytes: Uint8Array): string {
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

// Base64 转 Uint8Array
export function fromBase64(base64: string): Uint8Array {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
}

// 数字转 BigEndian Uint8Array (8 bytes)
export function uint64ToBytes(n: number): Uint8Array {
    const buffer = new ArrayBuffer(8);
    const view = new DataView(buffer);
    // JavaScript number 精度有限，这里简化处理
    view.setUint32(0, Math.floor(n / 0x100000000), false);
    view.setUint32(4, n >>> 0, false);
    return new Uint8Array(buffer);
}

// 数字转 BigEndian Uint8Array (4 bytes)
export function uint32ToBytes(n: number): Uint8Array {
    const buffer = new ArrayBuffer(4);
    const view = new DataView(buffer);
    view.setUint32(0, n, false);
    return new Uint8Array(buffer);
}

// 拼接多个 Uint8Array
export function concatBytes(...arrays: Uint8Array[]): Uint8Array {
    const totalLength = arrays.reduce((sum, arr) => sum + arr.length, 0);
    const result = new Uint8Array(totalLength);
    let offset = 0;
    for (const arr of arrays) {
        result.set(arr, offset);
        offset += arr.length;
    }
    return result;
}
