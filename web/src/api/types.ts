// 区块链数据类型定义（与后端一致）

export type Address = string;

// 交易
export interface Tx {
    id?: string;
    from: Address;      // 发送方地址，coinbase 为空
    to: Address;        // 接收方地址
    amount: number;     // 转账金额
    nonce: number;      // 交易 nonce
    pubKey?: string;    // 公钥 base64
    sig?: string;       // 签名 base64
    timestamp: number;  // 时间戳
}

// 区块
export interface Block {
    height: number;
    prevHash: string;
    hash: string;
    timestamp: number;
    nonce: number;
    difficulty: number;
    merkleRoot?: string;
    txs: Tx[];
}

// 账户状态
export interface Account {
    balance: number;
    nonce: number;
}

// Peer 节点
export interface Peer {
    addr: string;
    lastSeen: number;
}

// API 响应类型
export interface HealthResponse {
    ok: boolean;
    height: number;
}

export interface ChainResponse {
    blocks: Block[];
}

export interface StateResponse {
    accounts: Record<Address, Account>;
}

export interface MempoolResponse {
    txs: Tx[];
}

export interface TxResponse {
    accepted: boolean;
    txid?: string;
    error?: string;
}

export interface MineResponse {
    mined: boolean;
    hash?: string;
    height?: number;
    error?: string;
}

export interface PeersResponse {
    peers: Peer[];
}
