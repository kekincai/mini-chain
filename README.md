# Mini-Chain: 最小区块链节点

一个用 Go 实现的最小可用区块链节点，支持：
- **PoW 共识**：基于 SHA256 的工作量证明
- **Account Model**：账户余额模型（非 UTXO）
- **Ed25519 签名**：交易签名验证
- **HTTP P2P**：节点间通过 HTTP 通信
- **最长链规则**：简化的分叉处理

## 快速开始

### 1. 编译

```bash
go build -o mini-chain ./cmd/node
```

### 2. 生成钱包

```bash
# 生成钱包 A（用于 faucet 和挖矿）
./mini-chain wallet new
# 输出示例：
# 地址 (Address): LnlBKqOD0DETwuOKwcQICQ5ilNjeUNuN17ZfC7YWGDE=
# 私钥 (PrivateKey): tkgXR1EnAucaeLqrh3FL8LyctOhkhqj3gcF5pTJY5oQueUEqo4PQMRPC44rBxAgJDmKU2N5Q243Xtl8LthYYMQ==

# 生成钱包 B（用于接收转账）
./mini-chain wallet new
```

### 3. 启动三个节点

```bash
# 终端 1 - 节点 1（矿工节点）
./mini-chain node --addr 127.0.0.1:8001 --data ./data/node1 \
  --peers 127.0.0.1:8002,127.0.0.1:8003 \
  --miner <钱包A地址> \
  --faucet <钱包A地址>:1000 \
  --difficulty 16

# 终端 2 - 节点 2
./mini-chain node --addr 127.0.0.1:8002 --data ./data/node2 \
  --peers 127.0.0.1:8001,127.0.0.1:8003 \
  --difficulty 16

# 终端 3 - 节点 3
./mini-chain node --addr 127.0.0.1:8003 --data ./data/node3 \
  --peers 127.0.0.1:8001,127.0.0.1:8002 \
  --difficulty 16
```

### 4. 验证节点运行

```bash
# 检查健康状态
curl http://127.0.0.1:8001/health

# 查看链
curl http://127.0.0.1:8001/chain

# 查看状态（账户余额）
curl http://127.0.0.1:8001/state
```

### 5. 挖矿

```bash
# 在节点 1 触发挖矿
curl -X POST http://127.0.0.1:8001/mine

# 验证其他节点同步
curl http://127.0.0.1:8002/health  # 检查高度
curl http://127.0.0.1:8003/health
```

### 6. 发送交易

```bash
# 使用钱包命令签名交易
./mini-chain wallet sign-tx \
  -privkey "<钱包A私钥>" \
  -to "<钱包B地址>" \
  -amount 100 \
  -nonce 1

# 将输出的 JSON 发送到节点
curl -X POST http://127.0.0.1:8001/tx \
  -H "Content-Type: application/json" \
  -d '{
    "from": "<钱包A地址>",
    "to": "<钱包B地址>",
    "amount": 100,
    "nonce": 1,
    "pubKey": "<base64公钥>",
    "sig": "<base64签名>",
    "timestamp": 0
  }'

# 查看交易池
curl http://127.0.0.1:8001/mempool

# 挖矿打包交易
curl -X POST http://127.0.0.1:8001/mine

# 验证余额变化
curl http://127.0.0.1:8001/state
```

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

## 项目结构

```
mini-chain/
├── cmd/node/main.go          # 入口程序
├── internal/
│   ├── api/handlers.go       # HTTP API 处理器
│   ├── chain/
│   │   ├── types.go          # 数据结构定义
│   │   ├── pow.go            # 工作量证明
│   │   ├── verify.go         # 验证逻辑
│   │   ├── mempool.go        # 交易池
│   │   ├── storage.go        # 持久化
│   │   └── service.go        # 核心服务
│   ├── config/config.go      # 配置管理
│   ├── net/
│   │   ├── peer.go           # 节点管理
│   │   ├── sync.go           # 链同步
│   │   └── broadcast.go      # 广播
│   └── wallet/wallet.go      # 钱包（Ed25519）
├── go.mod
└── README.md
```

## 验收测试脚本

```bash
#!/bin/bash
# 完整验收测试

# 1. 编译
go build -o mini-chain ./cmd/node

# 2. 生成两个钱包
WALLET_A=$(./mini-chain wallet new 2>&1)
WALLET_B=$(./mini-chain wallet new 2>&1)

echo "钱包 A:"
echo "$WALLET_A"
echo ""
echo "钱包 B:"
echo "$WALLET_B"

# 提取地址（手动替换下面的值）
ADDR_A="<钱包A地址>"
PRIV_A="<钱包A私钥>"
ADDR_B="<钱包B地址>"

# 3. 清理旧数据
rm -rf ./data

# 4. 启动节点（在不同终端执行）
# ./mini-chain node --addr 127.0.0.1:8001 --data ./data/node1 --peers 127.0.0.1:8002,127.0.0.1:8003 --miner $ADDR_A --faucet $ADDR_A:1000 --difficulty 16
# ./mini-chain node --addr 127.0.0.1:8002 --data ./data/node2 --peers 127.0.0.1:8001,127.0.0.1:8003 --difficulty 16
# ./mini-chain node --addr 127.0.0.1:8003 --data ./data/node3 --peers 127.0.0.1:8001,127.0.0.1:8002 --difficulty 16

# 5. 等待节点启动后执行测试
sleep 2

# 检查 genesis
echo "=== 检查 Genesis ==="
curl -s http://127.0.0.1:8001/chain | head -50

# 挖矿
echo "=== 挖矿 ==="
curl -s -X POST http://127.0.0.1:8001/mine

# 检查同步
echo "=== 检查同步 ==="
sleep 2
curl -s http://127.0.0.1:8002/health
curl -s http://127.0.0.1:8003/health

# 查看余额
echo "=== 查看余额 ==="
curl -s http://127.0.0.1:8001/state
```

## 许可证

MIT
