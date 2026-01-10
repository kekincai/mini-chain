# Mini-Chain Web 前端

区块链浏览器 + 钱包 + 挖矿面板

## 功能

- 📊 **Dashboard**: 节点概览（高度、交易池、peers）
- 🧱 **区块浏览**: 区块列表、区块详情、交易详情
- 💼 **钱包**: 生成 Ed25519 密钥对、查看余额、发送交易
- ⛏️ **挖矿**: 一键触发 PoW 挖矿
- 🌐 **多节点**: 支持切换不同节点

## 快速开始

### 1. 安装依赖

```bash
cd web
npm install
```

### 2. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:5173

### 3. 确保后端节点运行

```bash
# 在 mini-chain 目录
./mini-chain node --addr 127.0.0.1:8001 --data ./data/node1 \
  --miner <地址> --faucet <地址>:1000 --difficulty 12
```

## 验收测试

### 完整流程测试

1. **启动 3 个后端节点**
```bash
# 终端 1
./mini-chain node --addr 127.0.0.1:8001 --data ./data/node1 \
  --peers 127.0.0.1:8002,127.0.0.1:8003 \
  --miner <地址A> --faucet <地址A>:1000 --difficulty 12

# 终端 2
./mini-chain node --addr 127.0.0.1:8002 --data ./data/node2 \
  --peers 127.0.0.1:8001,127.0.0.1:8003 --difficulty 12

# 终端 3
./mini-chain node --addr 127.0.0.1:8003 --data ./data/node3 \
  --peers 127.0.0.1:8001,127.0.0.1:8002 --difficulty 12
```

2. **启动前端**
```bash
cd web && npm run dev
```

3. **测试流程**
   - 打开 http://localhost:5173
   - 在「设置」页确认 3 个节点已添加
   - 切换到 node1，在「钱包」页生成地址 A
   - 切换到 node2，在「钱包」页生成地址 B
   - 切换回 node1，发送 A→B 转账交易
   - 在「挖矿」页点击挖矿
   - 切换到 node2，查看「区块」和「钱包」余额是否同步

## 技术栈

- React 18 + TypeScript
- Vite
- Tailwind CSS
- Zustand (状态管理)
- @noble/ed25519 (签名)
- React Router

## 目录结构

```
web/
├── src/
│   ├── api/           # API 客户端和类型定义
│   ├── components/    # 通用组件
│   ├── crypto/        # 钱包和签名
│   ├── pages/         # 页面组件
│   ├── store/         # 状态管理
│   ├── utils/         # 工具函数
│   ├── App.tsx        # 主应用
│   └── main.tsx       # 入口
├── package.json
└── vite.config.ts
```

## 注意事项

- 私钥仅存储在浏览器 localStorage，请勿用于生产环境
- 后端需要开启 CORS（已在 Go 代码中添加）
- 签名格式必须与后端 `SignBytes()` 完全一致
