# Mini-Chain: 最小区块链节点

一个用 Go 实现的最小可用区块链节点，支持：
- **PoW 共识**：基于 SHA256 的工作量证明
- **Account Model**：账户余额模型（非 UTXO）
- **Ed25519 签名**：交易签名验证
- **HTTP P2P**：节点间通过 HTTP 通信
- **最长链规则**：简化的分叉处理
- **Web 前端**：区块链浏览器 + 钱包 + 挖矿面板

## 项目结构

```
mini-chain/
├── cmd/node/          # Go 后端入口
├── internal/          # Go 后端核心逻辑
├── web/               # React 前端
├── go.mod
└── README.md
```

## 快速开始

### 1. 编译后端

```bash
go build -o mini-chain ./cmd/node
```

### 2. 生成钱包

```bash
./mini-chain wallet new
```

### 3. 启动节点

```bash
# 节点 1（矿工节点）
./mini-chain node --addr 127.0.0.1:8001 --data ./data/node1 \
  --peers 127.0.0.1:8002,127.0.0.1:8003 \
  --miner <钱包地址> --faucet <钱包地址>:1000 --difficulty 12

# 节点 2
./mini-chain node --addr 127.0.0.1:8002 --data ./data/node2 \
  --peers 127.0.0.1:8001,127.0.0.1:8003 --difficulty 12

# 节点 3
./mini-chain node --addr 127.0.0.1:8003 --data ./data/node3 \
  --peers 127.0.0.1:8001,127.0.0.1:8002 --difficulty 12
```

### 4. 启动前端

```bash
cd web
npm install
npm run dev
```

访问 http://localhost:5173

## API 文档

| 端点 | 方法 | 描述 |
|------|------|------|
| `/health` | GET | 健康检查，返回节点高度 |
| `/chain` | GET | 获取完整区块链 |
| `/state` | GET | 获取所有账户状态 |
| `/mempool` | GET | 获取待处理交易 |
| `/peers` | GET | 获取对等节点列表 |
| `/tx` | POST | 提交交易 |
| `/block` | POST | 接收区块（节点间同步） |
| `/mine` | POST | 触发挖矿 |

## 命令行参数

```
--addr       节点监听地址（默认: 127.0.0.1:8001）
--data       数据目录（默认: ./data/node1）
--peers      对等节点地址，逗号分隔
--miner      矿工奖励地址
--faucet     水龙头地址:金额（genesis 预置余额）
--difficulty PoW 难度，前导零位数（默认: 16）
```

## 详细文档

- [零基础学习指南](docs/BEGINNER_GUIDE.md) - 从零开始学习 Go、React 和区块链（推荐新手阅读）
- [区块链教程](TUTORIAL.md) - 深入理解实现原理
- [前端文档](web/README.md) - Web 界面使用说明

## 许可证

MIT
