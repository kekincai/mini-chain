# Mini-Chain 零基础学习指南

> 本指南面向完全没有 Go、React 和区块链基础的学习者。我们会从最基本的概念讲起，一步步带你理解整个项目。

---

## 目录

1. [环境准备](#第一部分环境准备)
2. [区块链是什么](#第二部分区块链是什么)
3. [Go 语言快速入门](#第三部分go-语言快速入门)
4. [后端代码详解](#第四部分后端代码详解)
5. [React 快速入门](#第五部分react-快速入门)
6. [前端代码详解](#第六部分前端代码详解)
7. [动手实验](#第七部分动手实验)

---

## 第一部分：环境准备

### 1.1 安装 Go

Go 是 Google 开发的编程语言，以简洁高效著称。

**macOS:**
```bash
# 使用 Homebrew 安装
brew install go

# 验证安装
go version
# 输出类似: go version go1.21.0 darwin/arm64
```

**Windows:**
1. 访问 https://go.dev/dl/
2. 下载 Windows 安装包 (.msi)
3. 双击安装，一路下一步
4. 打开命令提示符，输入 `go version` 验证

**Linux:**
```bash
# Ubuntu/Debian
sudo apt update
sudo apt install golang-go

# 验证
go version
```

### 1.2 安装 Node.js

Node.js 是运行 JavaScript 的环境，前端开发必需。

**macOS:**
```bash
brew install node

# 验证
node --version  # 应该 >= 18
npm --version   # npm 是 Node 的包管理器
```

**Windows:**
1. 访问 https://nodejs.org/
2. 下载 LTS 版本
3. 安装后打开命令提示符验证

### 1.3 克隆项目

```bash
# 如果你有 git
git clone <项目地址>
cd mini-chain

# 或者直接下载 ZIP 解压
```

### 1.4 项目结构一览

```
mini-chain/
├── cmd/                    # 命令行入口
│   └── node/
│       └── main.go         # 程序启动点
├── internal/               # 内部包（核心逻辑）
│   ├── api/                # HTTP 接口
│   ├── chain/              # 区块链核心
│   ├── net/                # 网络通信
│   └── wallet/             # 钱包
├── web/                    # React 前端
│   ├── src/
│   │   ├── pages/          # 页面组件
│   │   ├── components/     # 通用组件
│   │   ├── api/            # API 调用
│   │   └── store/          # 状态管理
│   └── package.json        # 前端依赖
├── go.mod                  # Go 依赖
└── README.md
```

---

## 第二部分：区块链是什么

### 2.1 用银行账本理解区块链

想象一个公开的银行账本：

**传统银行账本（中心化）：**
```
银行保管唯一账本
├── 张三: 1000 元
├── 李四: 500 元
└── 王五: 2000 元

问题：
- 银行可以篡改记录
- 银行倒闭数据丢失
- 必须信任银行
```

**区块链账本（去中心化）：**
```
每个人都有一份完整账本副本

节点A的账本 ═══ 节点B的账本 ═══ 节点C的账本
     │              │              │
     ▼              ▼              ▼
  相同内容        相同内容        相同内容

优点：
- 没有单点故障
- 无法篡改（需要同时改所有副本）
- 不需要信任任何人
```

### 2.2 区块是什么

区块就像账本的一页，记录一段时间内的所有交易：

```
┌────────────────────────────────────┐
│           区块 #3                   │
├────────────────────────────────────┤
│ 上一区块哈希: 0000abc123...         │  ← 链接到前一个区块
│ 时间戳: 2024-01-15 10:30:00        │
│ 难度: 16                            │
│ Nonce: 58392                        │  ← 挖矿找到的数字
├────────────────────────────────────┤
│ 交易列表:                           │
│   1. 系统 → 矿工: 50 (挖矿奖励)     │
│   2. 张三 → 李四: 100               │
│   3. 王五 → 张三: 50                │
├────────────────────────────────────┤
│ 本区块哈希: 0000def456...           │  ← 由上面内容计算得出
└────────────────────────────────────┘
```

### 2.3 哈希是什么

哈希是一种"指纹"函数，把任意数据变成固定长度的字符串：

```
输入: "Hello"           → 哈希 → "2cf24dba5fb0a30e..."
输入: "Hello!"          → 哈希 → "33d890d1f4c5a7b2..."  (完全不同！)
输入: 一本书的全部内容   → 哈希 → "8a9f2b3c4d5e6f7a..."  (还是64字符)
```

**哈希的特点：**
1. **确定性**：相同输入永远得到相同输出
2. **单向性**：无法从哈希反推原始数据
3. **雪崩效应**：输入改一点，输出完全不同
4. **抗碰撞**：几乎不可能找到两个不同输入产生相同哈希

### 2.4 为什么区块链不可篡改

```
区块1          区块2          区块3
┌─────┐       ┌─────┐       ┌─────┐
│数据A│──────▶│数据B│──────▶│数据C│
│哈希X│       │前哈希X│      │前哈希Y│
└─────┘       │哈希Y│       │哈希Z│
              └─────┘       └─────┘

如果有人想篡改区块2的数据：
1. 数据B改变 → 哈希Y改变 → 变成哈希Y'
2. 区块3的"前哈希Y"不再匹配 → 区块3无效
3. 必须重新计算区块3的哈希
4. 如果还有区块4、5、6... 全部要重算
5. 而且要比其他所有节点算得快（几乎不可能）
```

### 2.5 工作量证明（PoW）是什么

**问题**：谁有权创建新区块？如果任何人都能随便创建，会很混乱。

**解决方案**：让创建区块变得"困难"，需要付出计算代价。

**规则**：区块的哈希必须以若干个 0 开头

```
难度 = 16 意味着哈希的二进制前16位必须是0
换算成十六进制，就是前4个字符必须是0

有效哈希:   0000a1b2c3d4e5f6...  ✓ (以0000开头)
无效哈希:   00a1b2c3d4e5f6g7...  ✗ (只有2个0)
无效哈希:   a1b2c3d4e5f6g7h8...  ✗ (没有前导0)
```

**挖矿过程**：
```
目标: 找到一个 Nonce，使得区块哈希以 0000 开头

尝试 Nonce=0:     Hash("区块数据+0")     = "a3f2b1c4..." ✗
尝试 Nonce=1:     Hash("区块数据+1")     = "8b1c2d3e..." ✗
尝试 Nonce=2:     Hash("区块数据+2")     = "f1e2d3c4..." ✗
...
尝试 Nonce=58392: Hash("区块数据+58392") = "0000def4..." ✓ 找到了！

这个过程平均需要尝试 2^16 = 65536 次
难度越高，需要的尝试次数指数增长
```

### 2.6 数字签名是什么

**问题**：如何证明一笔交易确实是账户主人发起的？

**解决方案**：数字签名，类似现实中的签名，但无法伪造。

```
密钥对:
┌─────────────────────────────────────────────┐
│  私钥 (保密)          公钥 (公开)            │
│  ════════════        ════════════           │
│  用于签名             用于验证签名            │
│  类似印章             类似印章的照片          │
│  绝对不能泄露         可以告诉任何人          │
└─────────────────────────────────────────────┘

签名过程:
1. 张三想转账给李四
2. 张三用私钥对交易内容签名
3. 任何人都可以用张三的公钥验证签名
4. 验证通过 = 确实是张三发起的
```

### 2.7 账户模型 vs UTXO 模型

**账户模型（本项目使用，以太坊也用）：**
```
状态:
├── 地址A: 余额=1000, nonce=5
├── 地址B: 余额=500,  nonce=3
└── 地址C: 余额=2000, nonce=0

转账: A → B 转 100
结果:
├── 地址A: 余额=900,  nonce=6  (扣款，nonce+1)
├── 地址B: 余额=600,  nonce=3  (收款)
└── 地址C: 余额=2000, nonce=0  (不变)
```

**UTXO 模型（比特币使用）：**
```
更复杂，类似现金找零，本项目不使用
```

---

## 第三部分：Go 语言快速入门

### 3.1 Go 的特点

- **简单**：语法简洁，关键字只有25个
- **高效**：编译成机器码，运行速度快
- **并发**：内置 goroutine，轻松处理并发
- **工具链完善**：格式化、测试、文档一应俱全

### 3.2 第一个 Go 程序

```go
// 文件: hello.go
package main  // 声明包名，main 是特殊的，表示可执行程序

import "fmt"  // 导入标准库的 fmt 包，用于格式化输出

func main() {  // main 函数是程序入口
    fmt.Println("Hello, 区块链!")
}
```

运行：
```bash
go run hello.go
# 输出: Hello, 区块链!
```

### 3.3 变量和类型

```go
// 变量声明
var name string = "张三"      // 完整写法
age := 25                     // 简短写法（自动推断类型）

// 基本类型
var a int = 100               // 整数
var b float64 = 3.14          // 浮点数
var c bool = true             // 布尔值
var d string = "hello"        // 字符串
var e []byte = []byte{1,2,3}  // 字节切片

// 常量
const BlockReward = 50
```

### 3.4 结构体（类似其他语言的类）

```go
// 定义结构体
type Account struct {
    Balance uint64  // 余额
    Nonce   uint64  // 交易计数
}

// 创建实例
acc := Account{
    Balance: 1000,
    Nonce:   0,
}

// 访问字段
fmt.Println(acc.Balance)  // 1000

// 结构体方法
func (a *Account) Deposit(amount uint64) {
    a.Balance += amount
}

acc.Deposit(500)
fmt.Println(acc.Balance)  // 1500
```

### 3.5 切片和映射

```go
// 切片（动态数组）
txs := []string{"tx1", "tx2", "tx3"}
txs = append(txs, "tx4")  // 添加元素
fmt.Println(len(txs))     // 4

// 映射（字典/哈希表）
accounts := map[string]uint64{
    "张三": 1000,
    "李四": 500,
}
accounts["王五"] = 2000    // 添加
balance := accounts["张三"] // 获取
delete(accounts, "李四")   // 删除
```

### 3.6 函数

```go
// 基本函数
func add(a, b int) int {
    return a + b
}

// 多返回值（Go 的特色）
func divide(a, b int) (int, error) {
    if b == 0 {
        return 0, errors.New("除数不能为零")
    }
    return a / b, nil
}

// 调用
result, err := divide(10, 2)
if err != nil {
    fmt.Println("错误:", err)
} else {
    fmt.Println("结果:", result)  // 5
}
```

### 3.7 错误处理

Go 没有异常，用返回值处理错误：

```go
// 函数返回 (结果, 错误)
func readFile(path string) ([]byte, error) {
    data, err := os.ReadFile(path)
    if err != nil {
        return nil, fmt.Errorf("读取文件失败: %w", err)
    }
    return data, nil
}

// 调用时检查错误
data, err := readFile("config.json")
if err != nil {
    log.Fatal(err)  // 打印错误并退出
}
// 继续处理 data...
```

### 3.8 接口

```go
// 定义接口
type Storage interface {
    Save(data []byte) error
    Load() ([]byte, error)
}

// 任何实现了这两个方法的类型都满足 Storage 接口
type FileStorage struct {
    path string
}

func (f *FileStorage) Save(data []byte) error {
    return os.WriteFile(f.path, data, 0644)
}

func (f *FileStorage) Load() ([]byte, error) {
    return os.ReadFile(f.path)
}

// FileStorage 自动满足 Storage 接口，不需要显式声明
```

### 3.9 并发（goroutine）

```go
// 启动一个 goroutine（轻量级线程）
go func() {
    fmt.Println("我在另一个 goroutine 中运行")
}()

// 使用 channel 通信
ch := make(chan int)

go func() {
    ch <- 42  // 发送数据
}()

value := <-ch  // 接收数据
fmt.Println(value)  // 42
```

### 3.10 包和模块

```go
// go.mod 文件定义模块
module mini-chain

go 1.21

require (
    golang.org/x/crypto v0.14.0
)

// 导入包
import (
    "fmt"                           // 标准库
    "mini-chain/internal/chain"     // 本项目的包
    "golang.org/x/crypto/ed25519"   // 第三方包
)
```

---

## 第四部分：后端代码详解

### 4.1 程序入口 (cmd/node/main.go)

```go
func main() {
    // 1. 解析命令行参数
    //    --addr 127.0.0.1:8001  监听地址
    //    --data ./data/node1    数据目录
    //    --peers ...            其他节点地址
    //    --miner ...            矿工地址
    //    --difficulty 16        挖矿难度
    
    // 2. 初始化各个组件
    storage := chain.NewStorage(dataDir)      // 存储
    state := chain.NewState()                 // 状态
    mempool := chain.NewMempool()             // 交易池
    service := chain.NewService(...)          // 核心服务
    
    // 3. 加载已有数据或创建创世区块
    
    // 4. 启动 HTTP 服务器
    http.ListenAndServe(addr, router)
    
    // 5. 启动后台任务（同步、自动挖矿等）
}
```

### 4.2 核心数据结构 (internal/chain/types.go)

```go
// 交易
type Tx struct {
    ID        string         // 交易ID = SHA256(交易内容)
    From      wallet.Address // 发送方（空=coinbase）
    To        wallet.Address // 接收方
    Amount    uint64         // 金额
    Nonce     uint64         // 发送方的交易序号
    PubKey    []byte         // 发送方公钥
    Sig       []byte         // 签名
    Timestamp int64          // 时间戳
}

// 区块
type Block struct {
    Height     uint64   // 高度（第几个区块）
    PrevHash   string   // 前一区块哈希
    Hash       string   // 本区块哈希
    Timestamp  int64    // 出块时间
    Nonce      uint64   // PoW 随机数
    Difficulty uint32   // 难度
    MerkleRoot string   // 交易默克尔根
    Txs        []Tx     // 交易列表
}

// 账户
type Account struct {
    Balance uint64  // 余额
    Nonce   uint64  // 最后使用的 nonce
}

// 全局状态
type State struct {
    Accounts map[wallet.Address]*Account
}
```

### 4.3 签名和验证 (internal/chain/verify.go)

```go
// 交易签名内容（必须确定性序列化）
func (tx *Tx) SignBytes() []byte {
    // 按固定顺序编码：From, To, Amount, Nonce, Timestamp
    // 不能用 JSON，因为字段顺序不确定
    buf := make([]byte, 0, 256)
    buf = append(buf, lengthPrefixedBytes([]byte(tx.From))...)
    buf = append(buf, lengthPrefixedBytes([]byte(tx.To))...)
    buf = binary.BigEndian.AppendUint64(buf, tx.Amount)
    buf = binary.BigEndian.AppendUint64(buf, tx.Nonce)
    buf = binary.BigEndian.AppendUint64(buf, uint64(tx.Timestamp))
    return buf
}

// 验证交易
func VerifyTxAgainstState(tx *Tx, state *State) error {
    // 1. coinbase 交易不需要验证签名
    if tx.IsCoinbase() {
        return nil
    }
    
    // 2. 验证签名
    if !wallet.Verify(tx.PubKey, tx.SignBytes(), tx.Sig) {
        return errors.New("签名验证失败")
    }
    
    // 3. 验证公钥对应地址
    if wallet.PubKeyToAddress(tx.PubKey) != tx.From {
        return errors.New("公钥与地址不匹配")
    }
    
    // 4. 验证 nonce（防止重放攻击）
    acc := state.GetAccount(tx.From)
    if tx.Nonce != acc.Nonce+1 {
        return fmt.Errorf("nonce 错误: 期望 %d, 实际 %d", 
            acc.Nonce+1, tx.Nonce)
    }
    
    // 5. 验证余额
    if acc.Balance < tx.Amount {
        return errors.New("余额不足")
    }
    
    return nil
}
```

### 4.4 工作量证明 (internal/chain/pow.go)

```go
// 检查哈希是否满足难度要求
func HasLeadingZeros(hashHex string, zeroBits uint32) bool {
    hashBytes, _ := hex.DecodeString(hashHex)
    
    bitsChecked := uint32(0)
    for _, b := range hashBytes {
        // 检查每个字节的每一位
        for i := 7; i >= 0; i-- {
            if bitsChecked >= zeroBits {
                return true  // 已检查足够的位
            }
            if (b>>i)&1 != 0 {
                return false  // 发现非零位
            }
            bitsChecked++
        }
    }
    return bitsChecked >= zeroBits
}

// 挖矿：寻找有效的 Nonce
func MineBlock(block *Block) (uint64, string) {
    block.Nonce = 0
    
    for {
        hash := block.ComputeHash()
        
        if HasLeadingZeros(hash, block.Difficulty) {
            return block.Nonce, hash  // 找到了！
        }
        
        block.Nonce++
        
        // 每100万次打印进度
        if block.Nonce%1000000 == 0 {
            log.Printf("尝试 Nonce: %d", block.Nonce)
        }
    }
}
```

### 4.5 HTTP API (internal/api/handlers.go)

```go
// 获取区块链
func (h *Handlers) GetChain(w http.ResponseWriter, r *http.Request) {
    chain := h.service.GetChain()
    json.NewEncoder(w).Encode(map[string]any{
        "blocks": chain.Blocks,
    })
}

// 提交交易
func (h *Handlers) PostTx(w http.ResponseWriter, r *http.Request) {
    var tx chain.Tx
    json.NewDecoder(r.Body).Decode(&tx)
    
    // 验证并添加到交易池
    err := h.service.AddTx(&tx)
    if err != nil {
        w.WriteHeader(400)
        json.NewEncoder(w).Encode(map[string]any{
            "accepted": false,
            "error":    err.Error(),
        })
        return
    }
    
    // 广播给其他节点
    h.broadcaster.BroadcastTx(&tx)
    
    json.NewEncoder(w).Encode(map[string]any{
        "accepted": true,
        "txid":     tx.ID,
    })
}

// 触发挖矿
func (h *Handlers) Mine(w http.ResponseWriter, r *http.Request) {
    block, err := h.service.MineBlock()
    if err != nil {
        // 处理错误...
    }
    
    // 广播新区块
    h.broadcaster.BroadcastBlock(block)
    
    json.NewEncoder(w).Encode(map[string]any{
        "mined":  true,
        "hash":   block.Hash,
        "height": block.Height,
    })
}
```

### 4.6 网络同步 (internal/net/sync.go)

```go
// 启动时从其他节点同步
func (s *Syncer) SyncFromPeers() error {
    var bestChain *chain.Chain
    
    for _, peer := range s.peers {
        // 请求对方的链
        resp, err := http.Get(peer.Addr + "/chain")
        if err != nil {
            continue  // 这个节点不可用，跳过
        }
        
        var result struct {
            Blocks []chain.Block `json:"blocks"`
        }
        json.NewDecoder(resp.Body).Decode(&result)
        
        // 选择最长的链
        if bestChain == nil || 
           len(result.Blocks) > len(bestChain.Blocks) {
            bestChain = &chain.Chain{Blocks: result.Blocks}
        }
    }
    
    // 切换到最长链
    if bestChain != nil {
        s.service.SyncChain(bestChain)
    }
    
    return nil
}
```

---

## 第五部分：React 快速入门

### 5.1 React 是什么

React 是 Facebook 开发的前端框架，用于构建用户界面。

**核心概念：**
- **组件**：UI 的独立单元，可复用
- **状态**：组件的数据，变化时自动更新界面
- **JSX**：在 JavaScript 中写 HTML

### 5.2 第一个组件

```tsx
// 函数组件
function Welcome() {
    return <h1>欢迎来到区块链世界！</h1>;
}

// 带参数的组件
function Greeting({ name }: { name: string }) {
    return <h1>你好，{name}！</h1>;
}

// 使用组件
function App() {
    return (
        <div>
            <Welcome />
            <Greeting name="张三" />
        </div>
    );
}
```

### 5.3 状态管理 (useState)

```tsx
import { useState } from 'react';

function Counter() {
    // useState 返回 [当前值, 设置函数]
    const [count, setCount] = useState(0);
    
    return (
        <div>
            <p>计数: {count}</p>
            <button onClick={() => setCount(count + 1)}>
                +1
            </button>
        </div>
    );
}
```

### 5.4 副作用 (useEffect)

```tsx
import { useState, useEffect } from 'react';

function BlockHeight() {
    const [height, setHeight] = useState(0);
    
    // useEffect 在组件加载后执行
    useEffect(() => {
        // 获取区块高度
        fetch('http://localhost:8001/health')
            .then(res => res.json())
            .then(data => setHeight(data.height));
        
        // 每3秒刷新一次
        const interval = setInterval(() => {
            fetch('http://localhost:8001/health')
                .then(res => res.json())
                .then(data => setHeight(data.height));
        }, 3000);
        
        // 清理函数（组件卸载时执行）
        return () => clearInterval(interval);
    }, []);  // 空数组表示只在首次加载时执行
    
    return <div>当前高度: {height}</div>;
}
```

### 5.5 条件渲染

```tsx
function WalletStatus({ address }: { address: string | null }) {
    // 条件渲染
    if (!address) {
        return <div>请先创建钱包</div>;
    }
    
    return <div>钱包地址: {address}</div>;
}

// 或者用三元表达式
function Status({ loading }: { loading: boolean }) {
    return (
        <div>
            {loading ? <span>加载中...</span> : <span>加载完成</span>}
        </div>
    );
}
```

### 5.6 列表渲染

```tsx
function BlockList({ blocks }: { blocks: Block[] }) {
    return (
        <ul>
            {blocks.map(block => (
                <li key={block.hash}>
                    区块 #{block.height}: {block.hash.slice(0, 16)}...
                </li>
            ))}
        </ul>
    );
}
```

### 5.7 TypeScript 基础

TypeScript 是带类型的 JavaScript，能在编译时发现错误。

```tsx
// 类型定义
interface Block {
    height: number;
    hash: string;
    prevHash: string;
    txs: Tx[];
}

interface Tx {
    id: string;
    from: string;
    to: string;
    amount: number;
}

// 函数参数类型
function formatHash(hash: string, length: number = 16): string {
    return hash.slice(0, length) + '...';
}

// 组件 props 类型
interface ButtonProps {
    label: string;
    onClick: () => void;
    disabled?: boolean;  // ? 表示可选
}

function Button({ label, onClick, disabled = false }: ButtonProps) {
    return (
        <button onClick={onClick} disabled={disabled}>
            {label}
        </button>
    );
}
```

### 5.8 Zustand 状态管理

本项目使用 Zustand 管理全局状态，比 Redux 简单很多：

```tsx
// store/nodeStore.ts
import { create } from 'zustand';

interface NodeState {
    currentNode: string;
    nodes: string[];
    setCurrentNode: (node: string) => void;
    addNode: (node: string) => void;
}

export const useNodeStore = create<NodeState>((set) => ({
    currentNode: 'http://127.0.0.1:8001',
    nodes: ['http://127.0.0.1:8001'],
    
    setCurrentNode: (node) => set({ currentNode: node }),
    
    addNode: (node) => set((state) => ({
        nodes: [...state.nodes, node]
    })),
}));

// 在组件中使用
function NodeSelector() {
    const { currentNode, nodes, setCurrentNode } = useNodeStore();
    
    return (
        <select 
            value={currentNode} 
            onChange={(e) => setCurrentNode(e.target.value)}
        >
            {nodes.map(node => (
                <option key={node} value={node}>{node}</option>
            ))}
        </select>
    );
}
```

---

## 第六部分：前端代码详解

### 6.1 项目结构

```
web/src/
├── api/
│   ├── client.ts      # API 调用封装
│   └── types.ts       # 类型定义
├── components/
│   ├── CopyButton.tsx # 复制按钮
│   ├── Loading.tsx    # 加载状态
│   ├── ErrorBanner.tsx# 错误提示
│   └── Toast.tsx      # 消息提示
├── crypto/
│   ├── wallet.ts      # 钱包生成
│   └── sign.ts        # 交易签名
├── pages/
│   ├── Dashboard.tsx  # 首页概览
│   ├── Blocks.tsx     # 区块列表
│   ├── Wallet.tsx     # 钱包管理
│   ├── Miner.tsx      # 挖矿页面
│   └── ...
├── store/
│   ├── nodeStore.ts   # 节点状态
│   └── walletStore.ts # 钱包状态
├── App.tsx            # 主组件
└── main.tsx           # 入口文件
```

### 6.2 API 调用 (api/client.ts)

```tsx
// 基础 API 客户端
class ApiClient {
    private baseUrl: string;
    
    constructor() {
        // 从状态管理获取当前节点
        this.baseUrl = useNodeStore.getState().currentNode;
    }
    
    // 获取健康状态
    async getHealth(): Promise<{ ok: boolean; height: number }> {
        const res = await fetch(`${this.baseUrl}/health`);
        return res.json();
    }
    
    // 获取区块链
    async getChain(): Promise<{ blocks: Block[] }> {
        const res = await fetch(`${this.baseUrl}/chain`);
        return res.json();
    }
    
    // 提交交易
    async postTx(tx: TxRequest): Promise<TxResponse> {
        const res = await fetch(`${this.baseUrl}/tx`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(tx),
        });
        return res.json();
    }
    
    // 触发挖矿
    async mine(maxTx: number = 100): Promise<MineResponse> {
        const res = await fetch(`${this.baseUrl}/mine`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ maxTx }),
        });
        return res.json();
    }
}

export const api = new ApiClient();
```

### 6.3 钱包生成 (crypto/wallet.ts)

```tsx
import * as ed from '@noble/ed25519';

// 生成新钱包
export async function createWallet() {
    // 生成随机私钥（32字节）
    const privKey = ed.utils.randomPrivateKey();
    
    // 从私钥派生公钥
    const pubKey = await ed.getPublicKeyAsync(privKey);
    
    // 地址 = Base64(公钥)
    const address = btoa(String.fromCharCode(...pubKey));
    
    return {
        privKey: btoa(String.fromCharCode(...privKey)),
        pubKey: btoa(String.fromCharCode(...pubKey)),
        address,
    };
}

// 从私钥恢复钱包
export async function walletFromPrivKey(privKeyBase64: string) {
    const privKeyBytes = Uint8Array.from(
        atob(privKeyBase64), c => c.charCodeAt(0)
    );
    const pubKey = await ed.getPublicKeyAsync(privKeyBytes);
    
    return {
        privKey: privKeyBase64,
        pubKey: btoa(String.fromCharCode(...pubKey)),
        address: btoa(String.fromCharCode(...pubKey)),
    };
}
```

### 6.4 交易签名 (crypto/sign.ts)

```tsx
import * as ed from '@noble/ed25519';

// 构造签名内容（必须与后端一致！）
function buildSignBytes(
    from: string,
    to: string,
    amount: number,
    nonce: number,
    timestamp: number
): Uint8Array {
    const parts: number[] = [];
    
    // 与后端相同的编码方式
    const fromBytes = new TextEncoder().encode(from);
    parts.push(...uint32ToBytes(fromBytes.length), ...fromBytes);
    
    const toBytes = new TextEncoder().encode(to);
    parts.push(...uint32ToBytes(toBytes.length), ...toBytes);
    
    parts.push(...uint64ToBytes(amount));
    parts.push(...uint64ToBytes(nonce));
    parts.push(...uint64ToBytes(timestamp));
    
    return new Uint8Array(parts);
}

// 签名交易
export async function signTx(
    privKeyBase64: string,
    from: string,
    to: string,
    amount: number,
    nonce: number,
    timestamp: number
): Promise<string> {
    const privKey = Uint8Array.from(
        atob(privKeyBase64), c => c.charCodeAt(0)
    );
    
    const message = buildSignBytes(from, to, amount, nonce, timestamp);
    const signature = await ed.signAsync(message, privKey);
    
    return btoa(String.fromCharCode(...signature));
}
```

### 6.5 页面组件示例 (pages/Dashboard.tsx)

```tsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Box, Clock, Globe, Coins } from 'lucide-react';
import { api } from '../api/client';

export default function Dashboard() {
    // 状态
    const [height, setHeight] = useState(0);
    const [mempoolCount, setMempoolCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    
    // 获取数据
    const fetchData = async () => {
        try {
            const [health, mempool] = await Promise.all([
                api.getHealth(),
                api.getMempool(),
            ]);
            setHeight(health.height);
            setMempoolCount(mempool.txs?.length || 0);
            setError('');
        } catch (err) {
            setError('连接节点失败');
        } finally {
            setLoading(false);
        }
    };
    
    // 组件加载时获取数据，每3秒刷新
    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 3000);
        return () => clearInterval(interval);
    }, []);
    
    if (loading) return <div>加载中...</div>;
    
    return (
        <div>
            <h1>概览</h1>
            
            {error && <div className="error">{error}</div>}
            
            <div className="stats">
                <StatCard icon={Box} label="区块高度" value={height} />
                <StatCard icon={Clock} label="待处理交易" value={mempoolCount} />
            </div>
        </div>
    );
}

// 统计卡片组件
function StatCard({ icon: Icon, label, value }) {
    return (
        <div className="stat-card">
            <Icon className="icon" />
            <span className="label">{label}</span>
            <span className="value">{value}</span>
        </div>
    );
}
```

---

## 第七部分：动手实验

### 实验 1：启动单节点

```bash
# 1. 编译后端
cd mini-chain
go build -o mini-chain ./cmd/node

# 2. 生成钱包
./mini-chain wallet new
# 输出:
# 地址: LnlBKqOD0DETwuOKwcQICQ5ilNjeUNuN17ZfC7YWGDE=
# 公钥: LnlBKqOD0DETwuOKwcQICQ5ilNjeUNuN17ZfC7YWGDE=
# 私钥: xxxxx（保存好！）

# 3. 启动节点（用你的地址替换）
./mini-chain node \
  --addr 127.0.0.1:8001 \
  --data ./data/node1 \
  --miner LnlBKqOD0DETwuOKwcQICQ5ilNjeUNuN17ZfC7YWGDE= \
  --faucet LnlBKqOD0DETwuOKwcQICQ5ilNjeUNuN17ZfC7YWGDE=:1000 \
  --difficulty 12

# 4. 测试 API
curl http://127.0.0.1:8001/health
# {"ok":true,"height":0}

curl http://127.0.0.1:8001/state
# {"accounts":{"LnlBKqOD...":{"balance":1000,"nonce":0}}}
```

### 实验 2：挖矿

```bash
# 触发挖矿
curl -X POST http://127.0.0.1:8001/mine

# 查看结果
curl http://127.0.0.1:8001/health
# {"ok":true,"height":1}

curl http://127.0.0.1:8001/chain
# 可以看到两个区块：genesis 和新挖的区块
```

### 实验 3：启动前端

```bash
# 新开一个终端
cd mini-chain/web

# 安装依赖（首次需要）
npm install

# 启动开发服务器
npm run dev

# 访问 http://localhost:5173
```

**前端功能：**
1. 概览页：查看区块高度、交易池状态
2. 区块页：浏览所有区块
3. 钱包页：创建/导入钱包，发送交易
4. 挖矿页：点击按钮触发挖矿
5. 设置页：管理节点连接

### 实验 4：多节点网络

```bash
# 终端 1：节点 1（矿工）
./mini-chain node \
  --addr 127.0.0.1:8001 \
  --data ./data/node1 \
  --peers 127.0.0.1:8002,127.0.0.1:8003 \
  --miner <你的地址> \
  --faucet <你的地址>:1000 \
  --difficulty 12

# 终端 2：节点 2
./mini-chain node \
  --addr 127.0.0.1:8002 \
  --data ./data/node2 \
  --peers 127.0.0.1:8001,127.0.0.1:8003 \
  --difficulty 12

# 终端 3：节点 3
./mini-chain node \
  --addr 127.0.0.1:8003 \
  --data ./data/node3 \
  --peers 127.0.0.1:8001,127.0.0.1:8002 \
  --difficulty 12
```

**验证同步：**
```bash
# 在节点 1 挖矿
curl -X POST http://127.0.0.1:8001/mine

# 检查节点 2 是否同步
curl http://127.0.0.1:8002/health
# 高度应该也是 1
```

### 实验 5：发送交易

```bash
# 1. 生成第二个钱包
./mini-chain wallet new
# 记录地址 B

# 2. 在前端钱包页面：
#    - 导入第一个钱包的私钥
#    - 发送 100 到地址 B
#    - 点击"签名并发送"

# 3. 查看交易池
curl http://127.0.0.1:8001/mempool
# 应该能看到待确认的交易

# 4. 挖矿打包交易
curl -X POST http://127.0.0.1:8001/mine

# 5. 查看状态变化
curl http://127.0.0.1:8001/state
# 地址 A 余额减少，地址 B 余额增加
```

### 实验 6：观察分叉（高级）

```bash
# 1. 断开节点 2 和节点 3 的网络连接
#    （修改 peers 参数重启，或者直接停止）

# 2. 在节点 1 挖 2 个块
curl -X POST http://127.0.0.1:8001/mine
curl -X POST http://127.0.0.1:8001/mine

# 3. 在节点 2 挖 1 个块
curl -X POST http://127.0.0.1:8002/mine

# 4. 重新连接网络
#    节点 2 会发现节点 1 的链更长，自动切换

# 5. 验证
curl http://127.0.0.1:8002/health
# 高度应该与节点 1 一致
```

---

## 常见问题

### Q: 编译报错 "package log/slog is not in GOROOT"
A: 需要 Go 1.21 或更高版本。运行 `go version` 检查，必要时升级 Go。

### Q: 前端连接不上后端
A: 检查后端是否启动，端口是否正确。后端已配置 CORS，应该不会有跨域问题。

### Q: 交易被拒绝 "nonce 错误"
A: nonce 必须是账户当前 nonce + 1。在前端钱包页面会自动填充正确的 nonce。

### Q: 挖矿很慢
A: 降低难度参数，比如 `--difficulty 8`。难度每增加 1，平均耗时翻倍。

### Q: 重启后数据丢失
A: 检查 `--data` 目录是否正确，数据保存在 `chain.json` 文件中。

---

## 下一步学习

1. **阅读源码**：从 `cmd/node/main.go` 开始，跟踪代码流程
2. **修改代码**：尝试添加新功能，比如交易费
3. **学习以太坊**：本项目是简化版，以太坊有更多高级特性
4. **了解其他共识**：PoS、PBFT、Raft 等

Happy Hacking! 🚀
