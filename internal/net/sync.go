// Package net 提供链同步功能
package net

import (
	"encoding/json"
	"fmt"
	"log/slog"

	"mini-chain/internal/chain"
)

// Syncer 负责与其他节点同步链
type Syncer struct {
	peerMgr *PeerManager
	service *chain.Service
	logger  *slog.Logger
}

// NewSyncer 创建同步器
func NewSyncer(peerMgr *PeerManager, service *chain.Service, logger *slog.Logger) *Syncer {
	return &Syncer{
		peerMgr: peerMgr,
		service: service,
		logger:  logger,
	}
}

// ChainResponse 链响应结构
type ChainResponse struct {
	Blocks []chain.Block `json:"blocks"`
}

// MempoolResponse 交易池响应结构
type MempoolResponse struct {
	Txs []chain.Tx `json:"txs"`
}

// SyncFromPeers 从所有 peers 同步链（选择最长链）
func (s *Syncer) SyncFromPeers() error {
	peers := s.peerMgr.GetPeers()
	if len(peers) == 0 {
		s.logger.Info("没有可用的 peers，跳过同步")
		return nil
	}

	var bestChain *chain.Chain
	var bestHeight uint64

	for _, peer := range peers {
		s.logger.Info("尝试从 peer 同步", "peer", peer.Addr)

		// 获取链
		respBody, err := s.peerMgr.SendRequest(peer.Addr, "GET", "/chain", nil)
		if err != nil {
			s.logger.Warn("获取链失败", "peer", peer.Addr, "error", err)
			continue
		}

		var chainResp ChainResponse
		if err := json.Unmarshal(respBody, &chainResp); err != nil {
			s.logger.Warn("解析链响应失败", "peer", peer.Addr, "error", err)
			continue
		}

		// 检查是否是更长的链
		if len(chainResp.Blocks) > 0 {
			height := chainResp.Blocks[len(chainResp.Blocks)-1].Height
			if height > bestHeight {
				bestHeight = height
				bestChain = &chain.Chain{Blocks: chainResp.Blocks}
				s.logger.Info("发现更长的链", "peer", peer.Addr, "height", height)
			}
		}
	}

	// 如果找到更长的链，尝试同步
	currentHeight := s.service.GetHeight()
	if bestChain != nil && bestHeight > currentHeight {
		// 使用 InitializeFromChain 完全替换本地链
		if err := s.service.InitializeFromChain(bestChain); err != nil {
			return fmt.Errorf("同步链失败: %w", err)
		}
		s.logger.Info("成功同步到新链", "height", bestHeight)
	} else {
		s.logger.Info("本地链已是最新", "localHeight", currentHeight)
	}

	return nil
}

// SyncMempool 从 peers 同步交易池
func (s *Syncer) SyncMempool() error {
	peers := s.peerMgr.GetPeers()
	if len(peers) == 0 {
		return nil
	}

	for _, peer := range peers {
		respBody, err := s.peerMgr.SendRequest(peer.Addr, "GET", "/mempool", nil)
		if err != nil {
			s.logger.Debug("获取 mempool 失败", "peer", peer.Addr, "error", err)
			continue
		}

		var mempoolResp MempoolResponse
		if err := json.Unmarshal(respBody, &mempoolResp); err != nil {
			s.logger.Debug("解析 mempool 响应失败", "peer", peer.Addr, "error", err)
			continue
		}

		// 添加交易到本地 mempool
		for _, tx := range mempoolResp.Txs {
			txCopy := tx
			if err := s.service.AddTx(&txCopy); err != nil {
				// 忽略无效交易
				continue
			}
		}
	}

	return nil
}
