// Package config 提供配置管理
package config

import (
	"mini-chain/internal/wallet"
	"strings"
)

// Config 节点配置
type Config struct {
	Addr         string         // 本节点监听地址
	DataDir      string         // 数据目录
	Peers        []string       // 对等节点地址列表
	MinerAddr    wallet.Address // 挖矿奖励地址
	Difficulty   uint32         // PoW 难度
	FaucetAddr   wallet.Address // 水龙头地址（genesis 预置余额）
	FaucetAmount uint64         // 水龙头金额
	AutoMine     bool           // 是否自动挖矿
}

// DefaultConfig 返回默认配置
func DefaultConfig() *Config {
	return &Config{
		Addr:         "127.0.0.1:8001",
		DataDir:      "./data/node1",
		Peers:        []string{},
		MinerAddr:    "",
		Difficulty:   16, // 约几秒一个块
		FaucetAddr:   "",
		FaucetAmount: 1000,
		AutoMine:     false,
	}
}

// ParsePeers 解析逗号分隔的 peers 字符串
func ParsePeers(peersStr string) []string {
	if peersStr == "" {
		return []string{}
	}
	peers := strings.Split(peersStr, ",")
	result := make([]string, 0, len(peers))
	for _, p := range peers {
		p = strings.TrimSpace(p)
		if p != "" {
			result = append(result, p)
		}
	}
	return result
}

// ParseFaucet 解析 faucet 参数（格式：addr:amount）
func ParseFaucet(faucetStr string) (wallet.Address, uint64) {
	if faucetStr == "" {
		return "", 0
	}
	// 从后往前找最后一个冒号（因为 base64 地址可能包含 = 但不包含 :）
	lastColon := strings.LastIndex(faucetStr, ":")
	if lastColon == -1 {
		return wallet.Address(faucetStr), 1000 // 默认金额
	}
	addr := wallet.Address(faucetStr[:lastColon])
	amountStr := faucetStr[lastColon+1:]
	var amount uint64 = 0
	// 简单解析数字
	for _, c := range amountStr {
		if c >= '0' && c <= '9' {
			amount = amount*10 + uint64(c-'0')
		}
	}
	if amount == 0 {
		amount = 1000
	}
	return addr, amount
}
