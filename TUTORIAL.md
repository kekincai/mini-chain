# Mini-Chain 区块链教程

本教程将带你深入理解这个最小区块链的实现原理。通过阅读本教程，你将学会：

1. 区块链的基本数据结构
2. 工作量证明（PoW）共识机制
3. 账户模型与交易验证
4. Ed25519 数字签名
5. P2P 网络与链同步

---

## 第一章：区块链基础概念

### 1.1 什么是区块链？

区块链是一个**分布式账本**，由一系列按时间顺序链接的区块组成。每个区块包含：
- 一批交易记录
- 前一个区块的哈希值（形成链式结构）
- 工作量证明（防止篡改）

```
┌─────────┐    ┌─────────┐    ┌─────────┐
│ Block 0 │───▶│ Block 1 │───▶│ Block 2 │
│ Genesis │    │         │    │         │
│ Hash: A │    │ Prev: A │    │ Prev: B │
└─────────┘    │ Hash: B │    │ Hash: C │
               └─────────┘    └─────────┘
```

### 1.2 为什么需要区块链？

传统系统依赖中心化数据库，存在单点故障和信任问题。区块链通过：
- **去中心化**：多个节点共同维护
- **不可篡改**：哈希链保证历史记录安全
- **共识机制**：所有节点对状态达成一致

---

## 第二章：数据结构设计

### 2.1 交易（Transaction）

我们使用 **Account Model**（账户模型），类似银行账户：

```go
type Tx struct {
    ID        string         // 交易唯一标识
    From      wallet.Address // 发送方地址
    To        wallet.Address // 接收方地址
    Amount    uint64         // 转账金额
    Nonce     uint64         // 防重放攻击
    PubKey    []byte         // 发送方公钥
    Sig       []byte         // 数字签名
    Timestamp int64          // 时间戳
}
```

**关键字段解释：**

- **Nonce**：每个账户的交易计数器，必须严格递增。防止同一笔交易被重复执行。
- **PubKey + Sig**：用于验证交易确实由 From 地址的所有者发起。

**Coinbase 交易**：
矿工奖励交易，`From` 为空，不需要签名：
```go
func (tx *Tx) IsCoinbase() bool {
    return tx.From == "" && tx.Nonce == 0 && tx.Sig == nil
}
```

### 2.2 区块（Block）

```go
type Block struct {
    Height     uint64   // 区块高度（第几个区块）
    PrevHash   string   // 前一区块哈希
    Hash       string   // 本区块哈希
    Timestamp  int64    // 出块时间
    Nonce      uint64   // PoW 随机数
    Difficulty uint32   // 难度（前导零位数）
    MerkleRoot string   // 交易 Merkle 根
    Txs        []Tx     // 交易列表
}
```

**区块哈希计算**：
```go
func (b *Block) ComputeHash() string {
    hash := sha256.Sum256(b.HeaderBytes())
    return hex.EncodeToString(hash[:])
}
```

### 2.3 状态（State）

全局状态记录所有账户的余额和 nonce：

```go
type Account struct {
    Balance uint64  // 余额
    Nonce   uint64  // 最后使用的 nonce
}

type State struct {
    Accounts map[Address]*Account
}
```

---

## 第三章：工作量证明（PoW）

### 3.1 什么是 PoW？

PoW 要求矿工找到一个 `Nonce` 值，使得区块哈希满足特定条件（前导零）。这需要大量计算，但验证很简单。

### 3.2 难度表示

我们用"前导零位数"表示难度：
- `Difficulty = 16` 表示哈希的二进制前 16 位必须是 0
- 难度越高，找到有效 nonce 越难

```go
// 检查哈希是否有足够的前导零
func HasLeadingZeros(hashHex string, zeroBits uint32) bool {
    hashBytes, _ := hex.DecodeString(hashHex)
    bitsChecked := uint32(0)
    for _, b := range hashBytes {
        for i := 7; i >= 0; i-- {
            if bitsChecked >= zeroBits {
                return true
            }
            if (b>>i)&1 != 0 {
                return false // 发现非零位
            }
            bitsChecked++
        }
    }
    return bitsChecked >= zeroBits
}
```

### 3.3 挖矿过程

```go
func MineBlock(block *Block) (uint64, string) {
    block.Nonce = 0
    for {
        hash := block.ComputeHash()
        if HasLeadingZeros(hash, block.Difficulty) {
            return block.Nonce, hash  // 找到了！
        }
        block.Nonce++  // 继续尝试
    }
}
```

**示例**：
```
难度: 16 (前导 16 个零位 = 4 个零十六进制字符)
尝试 Nonce=0: Hash=a3f2... ❌
尝试 Nonce=1: Hash=8b1c... ❌
...
尝试 Nonce=12847: Hash=0000f3a2... ✅
```

---

## 第四章：数字签名（Ed25519）

### 4.1 为什么需要签名？

签名证明交易确实由账户所有者发起，防止他人伪造交易。

### 4.2 Ed25519 算法

Ed25519 是一种高效的椭圆曲线签名算法：
- 私钥：64 字节，用于签名
- 公钥：32 字节，用于验证
- 签名：64 字节

```go
// 生成密钥对
pub, priv, _ := ed25519.GenerateKey(rand.Reader)

// 签名
sig := ed25519.Sign(priv, message)

// 验证
valid := ed25519.Verify(pub, message, sig)
```

### 4.3 地址生成

地址 = Base64(公钥)

```go
func PubKeyToAddress(pub ed25519.PublicKey) Address {
    return Address(base64.StdEncoding.EncodeToString(pub))
}
```

### 4.4 交易签名流程

```
1. 构造交易数据（不含签名）
2. 序列化为确定性字节 SignBytes()
3. 用私钥签名
4. 将签名和公钥附加到交易
```

**确定性序列化**很重要！JSON 的字段顺序不确定，所以我们用二进制编码：

```go
func (tx *Tx) SignBytes() []byte {
    buf := make([]byte, 0, 256)
    // 按固定顺序编码各字段
    buf = append(buf, lengthPrefix(tx.From)...)
    buf = append(buf, lengthPrefix(tx.To)...)
    buf = binary.BigEndian.AppendUint64(buf, tx.Amount)
    buf = binary.BigEndian.AppendUint64(buf, tx.Nonce)
    buf = binary.BigEndian.AppendUint64(buf, tx.Timestamp)
    return buf
}
```

---

## 第五章：交易验证

### 5.1 验证步骤

```go
func VerifyTxAgainstState(tx *Tx, state *State) error {
    // 1. 验证签名
    if !wallet.Verify(tx.PubKey, tx.SignBytes(), tx.Sig) {
        return errors.New("签名验证失败")
    }
    
    // 2. 验证公钥与地址匹配
    if PubKeyToAddress(tx.PubKey) != tx.From {
        return errors.New("公钥与地址不匹配")
    }
    
    // 3. 验证 nonce（防重放）
    acc := state.GetAccount(tx.From)
    if tx.Nonce != acc.Nonce + 1 {
        return errors.New("nonce 错误")
    }
    
    // 4. 验证余额
    if acc.Balance < tx.Amount {
        return errors.New("余额不足")
    }
    
    return nil
}
```

### 5.2 应用交易

```go
func ApplyTx(tx *Tx, state *State) {
    if tx.IsCoinbase() {
        // Coinbase: 给矿工增加奖励
        toAcc := state.GetAccount(tx.To)
        toAcc.Balance += tx.Amount
        return
    }
    
    // 普通交易
    fromAcc := state.GetAccount(tx.From)
    toAcc := state.GetAccount(tx.To)
    
    fromAcc.Balance -= tx.Amount
    fromAcc.Nonce = tx.Nonce
    toAcc.Balance += tx.Amount
}
```

---

## 第六章：区块验证

### 6.1 验证规则

```go
func VerifyBlock(block, prevBlock *Block, state *State) error {
    // 1. 高度连续
    if block.Height != prevBlock.Height + 1 {
        return errors.New("高度错误")
    }
    
    // 2. PrevHash 正确
    if block.PrevHash != prevBlock.Hash {
        return errors.New("PrevHash 错误")
    }
    
    // 3. PoW 有效
    if !CheckPoW(block) {
        return errors.New("PoW 验证失败")
    }
    
    // 4. 哈希正确
    if block.Hash != block.ComputeHash() {
        return errors.New("哈希错误")
    }
    
    // 5. 必须有 coinbase
    if !block.Txs[0].IsCoinbase() {
        return errors.New("缺少 coinbase")
    }
    
    // 6. 验证所有交易
    tempState := state.Clone()
    for _, tx := range block.Txs {
        if err := VerifyTxAgainstState(&tx, tempState); err != nil {
            return err
        }
        ApplyTx(&tx, tempState)
    }
    
    return nil
}
```

---

## 第七章：交易池（Mempool）

### 7.1 作用

Mempool 存储已验证但未打包的交易，等待矿工打包进区块。

### 7.2 实现

```go
type Mempool struct {
    txs map[string]*Tx  // txID -> Tx
}

// 添加交易（先验证）
func (m *Mempool) AddTx(tx *Tx, state *State) error {
    if err := VerifyTxAgainstState(tx, state); err != nil {
        return err
    }
    m.txs[tx.ID] = tx
    return nil
}

// 选择交易打包
func (m *Mempool) SelectTxs(maxN int, state *State) []*Tx {
    // 按时间排序，验证后选择
    // 同一发送方的交易必须 nonce 连续
}
```

---

## 第八章：P2P 网络

### 8.1 网络架构

我们使用简化的 HTTP P2P：
- 每个节点是一个 HTTP 服务器
- 节点间通过 HTTP 请求通信
- 静态 peers 列表（启动时配置）

```
┌─────────┐     HTTP      ┌─────────┐
│ Node 1  │◀────────────▶│ Node 2  │
│ :8001   │               │ :8002   │
└────┬────┘               └────┬────┘
     │                         │
     │         HTTP            │
     └────────────┬────────────┘
                  ▼
            ┌─────────┐
            │ Node 3  │
            │ :8003   │
            └─────────┘
```

### 8.2 广播

新交易和新区块需要广播给所有 peers：

```go
func (b *Broadcaster) BroadcastTx(tx *Tx) {
    for _, peer := range peers {
        go http.Post(peer + "/tx", tx)
    }
}

func (b *Broadcaster) BroadcastBlock(block *Block) {
    for _, peer := range peers {
        go http.Post(peer + "/block", block)
    }
}
```

### 8.3 链同步

节点启动时，从 peers 拉取链，选择最长的：

```go
func (s *Syncer) SyncFromPeers() {
    var bestChain *Chain
    
    for _, peer := range peers {
        chain := http.Get(peer + "/chain")
        if len(chain.Blocks) > len(bestChain.Blocks) {
            bestChain = chain
        }
    }
    
    // 验证并切换到最长链
    if bestChain != nil {
        service.SyncChain(bestChain)
    }
}
```

---

## 第九章：分叉处理

### 9.1 为什么会分叉？

当两个矿工几乎同时挖出区块时，网络中会出现两个版本的链：

```
        ┌─────────┐
        │ Block 2a│ (矿工 A 挖出)
       ╱└─────────┘
┌─────────┐
│ Block 1 │
└─────────┘
       ╲┌─────────┐
        │ Block 2b│ (矿工 B 挖出)
        └─────────┘
```

### 9.2 最长链规则

节点总是选择最长（或累计工作量最高）的链：

```go
func (s *Service) SyncChain(newChain *Chain) (bool, error) {
    // 新链更长才切换
    if len(newChain.Blocks) <= len(s.chain.Blocks) {
        return false, nil
    }
    
    // 验证新链
    newState := NewState()
    for _, block := range newChain.Blocks {
        if err := VerifyBlock(&block, ...); err != nil {
            return false, err
        }
        ApplyBlock(&block, newState)
    }
    
    // 切换
    s.chain = newChain
    s.state = newState
    return true, nil
}
```

---

## 第十章：持久化

### 10.1 数据文件

```
data/node1/
├── chain.json    # 完整区块链
├── state.json    # 当前状态（可选，可从链重放）
└── mempool.json  # 交易池（可选）
```

### 10.2 原子写入

防止写入中断导致数据损坏：

```go
func atomicWrite(path string, data []byte) error {
    tmpPath := path + ".tmp"
    
    // 1. 写入临时文件
    os.WriteFile(tmpPath, data, 0644)
    
    // 2. 原子重命名
    os.Rename(tmpPath, path)
    
    return nil
}
```

---

## 第十一章：完整流程示例

### 11.1 发送交易

```
用户 A 想转 100 给用户 B：

1. A 构造交易：{From: A, To: B, Amount: 100, Nonce: 1}
2. A 用私钥签名
3. A 发送到节点 1：POST /tx
4. 节点 1 验证交易，加入 mempool
5. 节点 1 广播给节点 2、3
6. 所有节点 mempool 都有这笔交易
```

### 11.2 挖矿出块

```
矿工触发挖矿：POST /mine

1. 从 mempool 选择交易
2. 创建 coinbase 交易（奖励矿工）
3. 构造区块（包含所有交易）
4. 计算 MerkleRoot
5. 寻找有效 Nonce（PoW）
6. 计算区块哈希
7. 添加到本地链
8. 更新状态
9. 从 mempool 移除已打包交易
10. 广播新区块
```

### 11.3 接收区块

```
节点收到新区块：POST /block

1. 检查是否已存在
2. 验证 PrevHash 是否匹配本地链顶
3. 验证 PoW
4. 验证所有交易
5. 添加到链
6. 更新状态
7. 清理 mempool
```

---

## 附录：常见问题

### Q1: 为什么用 Account Model 而不是 UTXO？

Account Model 更直观，类似银行账户。UTXO（比特币使用）更适合隐私保护，但实现复杂。

### Q2: 难度 16 意味着什么？

哈希的前 16 位必须是 0，即前 4 个十六进制字符是 0。平均需要 2^16 = 65536 次尝试。

### Q3: 如何防止双花？

1. Nonce 机制：同一账户的交易必须 nonce 递增
2. 状态验证：检查余额是否足够
3. 最长链规则：确保所有节点最终一致

### Q4: 这个实现有什么局限？

- 没有真正的 P2P 发现（静态 peers）
- 没有交易费
- 没有难度调整
- 简化的分叉处理

---

## 总结

通过这个最小区块链，你学习了：

1. **数据结构**：区块、交易、状态的设计
2. **共识机制**：PoW 如何保证安全
3. **密码学**：Ed25519 签名验证
4. **网络**：节点间如何通信同步
5. **状态机**：如何维护全局一致状态

这是理解比特币、以太坊等真实区块链的基础。继续探索，你可以添加：
- 智能合约
- 更复杂的共识（PoS、PBFT）
- 真正的 P2P 网络（libp2p）
- 轻节点（SPV）

Happy Hacking! 🚀
