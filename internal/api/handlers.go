// Package api 提供 HTTP API 处理器
package api

import (
	"encoding/json"
	"log/slog"
	"net/http"

	"mini-chain/internal/chain"
	"mini-chain/internal/net"
	"mini-chain/internal/wallet"
)

// Handler HTTP API 处理器
type Handler struct {
	service     *chain.Service
	broadcaster *net.Broadcaster
	minerAddr   wallet.Address
	logger      *slog.Logger
}

// NewHandler 创建 API 处理器
func NewHandler(service *chain.Service, broadcaster *net.Broadcaster, minerAddr wallet.Address, logger *slog.Logger) *Handler {
	return &Handler{
		service:     service,
		broadcaster: broadcaster,
		minerAddr:   minerAddr,
		logger:      logger,
	}
}

// HealthResponse 健康检查响应
type HealthResponse struct {
	OK     bool   `json:"ok"`
	Height uint64 `json:"height"`
}

// Health 健康检查
func (h *Handler) Health(w http.ResponseWriter, r *http.Request) {
	resp := HealthResponse{
		OK:     true,
		Height: h.service.GetHeight(),
	}
	writeJSON(w, http.StatusOK, resp)
}

// ChainResponse 链响应
type ChainResponse struct {
	Blocks []chain.Block `json:"blocks"`
}

// GetChain 获取完整链
func (h *Handler) GetChain(w http.ResponseWriter, r *http.Request) {
	c := h.service.GetChain()
	resp := ChainResponse{Blocks: c.Blocks}
	writeJSON(w, http.StatusOK, resp)
}

// StateResponse 状态响应
type StateResponse struct {
	Accounts map[wallet.Address]*chain.Account `json:"accounts"`
}

// GetState 获取当前状态
func (h *Handler) GetState(w http.ResponseWriter, r *http.Request) {
	state := h.service.GetState()
	resp := StateResponse{Accounts: state.Accounts}
	writeJSON(w, http.StatusOK, resp)
}

// MempoolResponse 交易池响应
type MempoolResponse struct {
	Txs []*chain.Tx `json:"txs"`
}

// GetMempool 获取交易池
func (h *Handler) GetMempool(w http.ResponseWriter, r *http.Request) {
	mempool := h.service.GetMempool()
	txs := mempool.GetAllTxs()
	resp := MempoolResponse{Txs: txs}
	writeJSON(w, http.StatusOK, resp)
}

// TxResponse 交易响应
type TxResponse struct {
	Accepted bool   `json:"accepted"`
	TxID     string `json:"txid,omitempty"`
	Error    string `json:"error,omitempty"`
}

// PostTx 提交交易
func (h *Handler) PostTx(w http.ResponseWriter, r *http.Request) {
	var tx chain.Tx
	if err := json.NewDecoder(r.Body).Decode(&tx); err != nil {
		writeJSON(w, http.StatusBadRequest, TxResponse{
			Accepted: false,
			Error:    "无效的请求体: " + err.Error(),
		})
		return
	}

	// 计算交易 ID
	if tx.ID == "" {
		tx.ID = tx.ComputeID()
	}

	// 检查是否已存在
	if h.service.GetMempool().HasTx(tx.ID) {
		writeJSON(w, http.StatusOK, TxResponse{
			Accepted: true,
			TxID:     tx.ID,
		})
		return
	}

	// 添加到 mempool
	if err := h.service.AddTx(&tx); err != nil {
		writeJSON(w, http.StatusBadRequest, TxResponse{
			Accepted: false,
			Error:    err.Error(),
		})
		return
	}

	// 广播到其他节点
	h.broadcaster.BroadcastTx(&tx)

	writeJSON(w, http.StatusOK, TxResponse{
		Accepted: true,
		TxID:     tx.ID,
	})
}

// BlockResponse 区块响应
type BlockResponse struct {
	Accepted  bool   `json:"accepted"`
	Switched  bool   `json:"switched,omitempty"`
	NewHeight uint64 `json:"newHeight,omitempty"`
	Error     string `json:"error,omitempty"`
}

// PostBlock 接收区块
func (h *Handler) PostBlock(w http.ResponseWriter, r *http.Request) {
	var block chain.Block
	if err := json.NewDecoder(r.Body).Decode(&block); err != nil {
		writeJSON(w, http.StatusBadRequest, BlockResponse{
			Accepted: false,
			Error:    "无效的请求体: " + err.Error(),
		})
		return
	}

	// 检查是否已存在
	if h.service.HasBlock(block.Hash) {
		writeJSON(w, http.StatusOK, BlockResponse{
			Accepted: true,
		})
		return
	}

	// 添加区块
	added, err := h.service.AddBlock(&block)
	if err != nil {
		writeJSON(w, http.StatusBadRequest, BlockResponse{
			Accepted: false,
			Error:    err.Error(),
		})
		return
	}

	writeJSON(w, http.StatusOK, BlockResponse{
		Accepted:  added,
		Switched:  added,
		NewHeight: h.service.GetHeight(),
	})
}

// MineRequest 挖矿请求
type MineRequest struct {
	MaxTx int `json:"maxTx"`
}

// MineResponse 挖矿响应
type MineResponse struct {
	Mined  bool   `json:"mined"`
	Hash   string `json:"hash,omitempty"`
	Height uint64 `json:"height,omitempty"`
	Error  string `json:"error,omitempty"`
}

// Mine 手动触发挖矿
func (h *Handler) Mine(w http.ResponseWriter, r *http.Request) {
	if h.minerAddr == "" {
		writeJSON(w, http.StatusBadRequest, MineResponse{
			Mined: false,
			Error: "未配置矿工地址",
		})
		return
	}

	var req MineRequest
	json.NewDecoder(r.Body).Decode(&req) // 忽略错误，使用默认值
	if req.MaxTx <= 0 {
		req.MaxTx = 100
	}

	block, err := h.service.Mine(h.minerAddr, req.MaxTx)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, MineResponse{
			Mined: false,
			Error: err.Error(),
		})
		return
	}

	// 广播新区块
	h.broadcaster.BroadcastBlock(block)

	writeJSON(w, http.StatusOK, MineResponse{
		Mined:  true,
		Hash:   block.Hash,
		Height: block.Height,
	})
}

// PeersResponse peers 响应
type PeersResponse struct {
	Peers []*net.Peer `json:"peers"`
}

// GetPeers 获取 peers 列表
func (h *Handler) GetPeers(w http.ResponseWriter, r *http.Request, peerMgr *net.PeerManager) {
	peers := peerMgr.GetPeers()
	writeJSON(w, http.StatusOK, PeersResponse{Peers: peers})
}

// writeJSON 写入 JSON 响应
func writeJSON(w http.ResponseWriter, status int, data interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(data)
}
