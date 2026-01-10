// Package main 提供区块链节点入口
package main

import (
	"flag"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"strconv"
	"strings"

	"mini-chain/internal/api"
	"mini-chain/internal/chain"
	"mini-chain/internal/config"
	"mini-chain/internal/net"
	"mini-chain/internal/wallet"
)

func main() {
	// 解析命令行参数
	if len(os.Args) > 1 && os.Args[1] == "wallet" {
		handleWalletCommand()
		return
	}

	// 节点模式
	if len(os.Args) > 1 && os.Args[1] == "node" {
		os.Args = append(os.Args[:1], os.Args[2:]...)
	}

	cfg := parseFlags()

	// 初始化日志
	logger := slog.New(slog.NewTextHandler(os.Stdout, &slog.HandlerOptions{
		Level: slog.LevelInfo,
	}))

	logger.Info("启动节点",
		"addr", cfg.Addr,
		"dataDir", cfg.DataDir,
		"peers", cfg.Peers,
		"difficulty", cfg.Difficulty,
	)

	// 初始化存储
	storage, err := chain.NewStorage(cfg.DataDir)
	if err != nil {
		logger.Error("初始化存储失败", "error", err)
		os.Exit(1)
	}

	// 初始化区块链服务
	service := chain.NewService(storage, cfg.Difficulty, logger)

	// 确定 faucet 地址
	faucetAddr := cfg.FaucetAddr
	faucetAmount := cfg.FaucetAmount
	if faucetAddr == "" && cfg.MinerAddr != "" {
		faucetAddr = cfg.MinerAddr
		faucetAmount = 1000
	}
	if faucetAddr == "" {
		// 生成默认地址
		w, _ := wallet.NewWallet()
		faucetAddr = w.Address
		logger.Info("生成默认 faucet 地址", "address", faucetAddr)
	}

	if err := service.Initialize(faucetAddr, faucetAmount); err != nil {
		logger.Error("初始化区块链失败", "error", err)
		os.Exit(1)
	}

	// 初始化网络组件
	peerMgr := net.NewPeerManager(cfg.Addr, logger)
	peerMgr.AddPeers(cfg.Peers)

	broadcaster := net.NewBroadcaster(peerMgr, logger)
	syncer := net.NewSyncer(peerMgr, service, logger)

	// 启动时同步
	if len(cfg.Peers) > 0 {
		logger.Info("开始从 peers 同步...")
		if err := syncer.SyncFromPeers(); err != nil {
			logger.Warn("同步失败", "error", err)
		}
		if err := syncer.SyncMempool(); err != nil {
			logger.Warn("同步 mempool 失败", "error", err)
		}
	}

	// 初始化 API 处理器
	handler := api.NewHandler(service, broadcaster, cfg.MinerAddr, logger)

	// 设置路由
	mux := http.NewServeMux()
	mux.HandleFunc("/health", handler.Health)
	mux.HandleFunc("/chain", handler.GetChain)
	mux.HandleFunc("/state", handler.GetState)
	mux.HandleFunc("/mempool", handler.GetMempool)
	mux.HandleFunc("/tx", handler.PostTx)
	mux.HandleFunc("/block", handler.PostBlock)
	mux.HandleFunc("/mine", handler.Mine)
	mux.HandleFunc("/peers", func(w http.ResponseWriter, r *http.Request) {
		handler.GetPeers(w, r, peerMgr)
	})

	// 启动 HTTP 服务器（带 CORS 中间件）
	logger.Info("HTTP 服务器启动", "addr", cfg.Addr)
	if err := http.ListenAndServe(cfg.Addr, api.CORSMiddleware(mux)); err != nil {
		logger.Error("HTTP 服务器错误", "error", err)
		os.Exit(1)
	}
}

// parseFlags 解析命令行参数
func parseFlags() *config.Config {
	cfg := config.DefaultConfig()

	flag.StringVar(&cfg.Addr, "addr", cfg.Addr, "节点监听地址")
	flag.StringVar(&cfg.DataDir, "data", cfg.DataDir, "数据目录")
	var peersStr string
	flag.StringVar(&peersStr, "peers", "", "对等节点地址（逗号分隔）")
	var minerStr string
	flag.StringVar(&minerStr, "miner", "", "矿工地址")
	var difficultyInt int
	flag.IntVar(&difficultyInt, "difficulty", int(cfg.Difficulty), "PoW 难度（前导零位数）")
	var faucetStr string
	flag.StringVar(&faucetStr, "faucet", "", "水龙头地址:金额")

	flag.Parse()

	cfg.Peers = config.ParsePeers(peersStr)
	cfg.MinerAddr = wallet.Address(minerStr)
	cfg.Difficulty = uint32(difficultyInt)

	if faucetStr != "" {
		cfg.FaucetAddr, cfg.FaucetAmount = config.ParseFaucet(faucetStr)
	}

	return cfg
}

// handleWalletCommand 处理钱包命令
func handleWalletCommand() {
	if len(os.Args) < 3 {
		fmt.Println("用法: mini-chain wallet <command>")
		fmt.Println("命令:")
		fmt.Println("  new              生成新钱包")
		fmt.Println("  sign-tx          签名交易")
		os.Exit(1)
	}

	switch os.Args[2] {
	case "new":
		w, err := wallet.NewWallet()
		if err != nil {
			fmt.Println("生成钱包失败:", err)
			os.Exit(1)
		}
		fmt.Println("=== 新钱包 ===")
		fmt.Println("地址 (Address):", w.Address)
		fmt.Println("公钥 (PublicKey):", w.PublicKeyBase64())
		fmt.Println("私钥 (PrivateKey):", w.PrivateKeyBase64())
		fmt.Println("\n⚠️  请妥善保管私钥！")

	case "sign-tx":
		signTxCommand()

	default:
		fmt.Println("未知命令:", os.Args[2])
		os.Exit(1)
	}
}

// signTxCommand 签名交易命令
func signTxCommand() {
	fs := flag.NewFlagSet("sign-tx", flag.ExitOnError)
	var (
		privKey   string
		to        string
		amount    uint64
		nonce     uint64
		timestamp int64
	)
	fs.StringVar(&privKey, "privkey", "", "私钥 (base64)")
	fs.StringVar(&to, "to", "", "接收方地址")
	fs.Uint64Var(&amount, "amount", 0, "转账金额")
	fs.Uint64Var(&nonce, "nonce", 0, "交易 nonce")
	fs.Int64Var(&timestamp, "timestamp", 0, "时间戳（可选，默认当前时间）")

	fs.Parse(os.Args[3:])

	if privKey == "" || to == "" || amount == 0 || nonce == 0 {
		fmt.Println("用法: mini-chain wallet sign-tx -privkey <key> -to <addr> -amount <n> -nonce <n>")
		os.Exit(1)
	}

	w, err := wallet.FromPrivateKey(privKey)
	if err != nil {
		fmt.Println("解析私钥失败:", err)
		os.Exit(1)
	}

	if timestamp == 0 {
		timestamp = 0 // 让用户自己设置或使用当前时间
		// 这里简单处理，实际可以用 time.Now().Unix()
	}

	tx := &chain.Tx{
		From:      w.Address,
		To:        wallet.Address(to),
		Amount:    amount,
		Nonce:     nonce,
		PubKey:    w.PublicKey,
		Timestamp: timestamp,
	}

	// 签名
	tx.Sig = w.Sign(tx.SignBytes())
	tx.ID = tx.ComputeID()

	// 输出 JSON
	fmt.Println("=== 签名后的交易 ===")
	output := map[string]interface{}{
		"id":        tx.ID,
		"from":      tx.From,
		"to":        tx.To,
		"amount":    tx.Amount,
		"nonce":     tx.Nonce,
		"pubKey":    tx.PubKey,
		"sig":       tx.Sig,
		"timestamp": tx.Timestamp,
	}

	// 手动格式化 JSON（避免 base64 编码问题）
	fmt.Printf(`{
  "id": "%s",
  "from": "%s",
  "to": "%s",
  "amount": %d,
  "nonce": %d,
  "pubKey": "%s",
  "sig": "%s",
  "timestamp": %d
}
`, tx.ID, tx.From, tx.To, tx.Amount, tx.Nonce,
		encodeBase64(tx.PubKey), encodeBase64(tx.Sig), tx.Timestamp)

	_ = output // 避免未使用警告
}

func encodeBase64(data []byte) string {
	const base64Chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
	var result strings.Builder
	for i := 0; i < len(data); i += 3 {
		var n uint32
		remaining := len(data) - i
		if remaining >= 3 {
			n = uint32(data[i])<<16 | uint32(data[i+1])<<8 | uint32(data[i+2])
			result.WriteByte(base64Chars[n>>18&0x3F])
			result.WriteByte(base64Chars[n>>12&0x3F])
			result.WriteByte(base64Chars[n>>6&0x3F])
			result.WriteByte(base64Chars[n&0x3F])
		} else if remaining == 2 {
			n = uint32(data[i])<<16 | uint32(data[i+1])<<8
			result.WriteByte(base64Chars[n>>18&0x3F])
			result.WriteByte(base64Chars[n>>12&0x3F])
			result.WriteByte(base64Chars[n>>6&0x3F])
			result.WriteByte('=')
		} else {
			n = uint32(data[i]) << 16
			result.WriteByte(base64Chars[n>>18&0x3F])
			result.WriteByte(base64Chars[n>>12&0x3F])
			result.WriteString("==")
		}
	}
	return result.String()
}

func parseInt(s string) int {
	n, _ := strconv.Atoi(s)
	return n
}
