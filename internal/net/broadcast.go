// Package net 提供广播功能
package net

import (
	"log/slog"

	"mini-chain/internal/chain"
)

// Broadcaster 负责向网络广播交易和区块
type Broadcaster struct {
	peerMgr *PeerManager
	logger  *slog.Logger
}

// NewBroadcaster 创建广播器
func NewBroadcaster(peerMgr *PeerManager, logger *slog.Logger) *Broadcaster {
	return &Broadcaster{
		peerMgr: peerMgr,
		logger:  logger,
	}
}

// BroadcastTx 广播交易到所有 peers
func (b *Broadcaster) BroadcastTx(tx *chain.Tx) {
	b.logger.Info("广播交易", "txid", tx.ID)
	b.peerMgr.BroadcastToAll("POST", "/tx", tx)
}

// BroadcastBlock 广播区块到所有 peers
func (b *Broadcaster) BroadcastBlock(block *chain.Block) {
	b.logger.Info("广播区块", "height", block.Height, "hash", block.Hash)
	b.peerMgr.BroadcastToAll("POST", "/block", block)
}
