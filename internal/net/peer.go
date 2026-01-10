// Package net 提供 P2P 网络功能
package net

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"sync"
	"time"
)

// Peer 表示一个对等节点
type Peer struct {
	Addr     string `json:"addr"`
	LastSeen int64  `json:"lastSeen"`
}

// PeerManager 管理对等节点
type PeerManager struct {
	mu     sync.RWMutex
	peers  map[string]*Peer
	self   string // 本节点地址
	logger *slog.Logger
	client *http.Client
}

// NewPeerManager 创建节点管理器
func NewPeerManager(selfAddr string, logger *slog.Logger) *PeerManager {
	return &PeerManager{
		peers:  make(map[string]*Peer),
		self:   selfAddr,
		logger: logger,
		client: &http.Client{
			Timeout: 5 * time.Second,
		},
	}
}

// AddPeer 添加对等节点
func (pm *PeerManager) AddPeer(addr string) {
	if addr == pm.self {
		return // 不添加自己
	}
	pm.mu.Lock()
	defer pm.mu.Unlock()
	pm.peers[addr] = &Peer{
		Addr:     addr,
		LastSeen: time.Now().Unix(),
	}
}

// AddPeers 批量添加对等节点
func (pm *PeerManager) AddPeers(addrs []string) {
	for _, addr := range addrs {
		pm.AddPeer(addr)
	}
}

// GetPeers 获取所有对等节点
func (pm *PeerManager) GetPeers() []*Peer {
	pm.mu.RLock()
	defer pm.mu.RUnlock()
	peers := make([]*Peer, 0, len(pm.peers))
	for _, p := range pm.peers {
		peers = append(peers, p)
	}
	return peers
}

// UpdateLastSeen 更新节点最后活跃时间
func (pm *PeerManager) UpdateLastSeen(addr string) {
	pm.mu.Lock()
	defer pm.mu.Unlock()
	if p, ok := pm.peers[addr]; ok {
		p.LastSeen = time.Now().Unix()
	}
}

// SendRequest 向指定节点发送 HTTP 请求
func (pm *PeerManager) SendRequest(addr, method, path string, body interface{}) ([]byte, error) {
	url := fmt.Sprintf("http://%s%s", addr, path)

	var reqBody io.Reader
	if body != nil {
		data, err := json.Marshal(body)
		if err != nil {
			return nil, fmt.Errorf("序列化请求体失败: %w", err)
		}
		reqBody = bytes.NewReader(data)
	}

	req, err := http.NewRequest(method, url, reqBody)
	if err != nil {
		return nil, fmt.Errorf("创建请求失败: %w", err)
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := pm.client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("发送请求失败: %w", err)
	}
	defer resp.Body.Close()

	respBody, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("读取响应失败: %w", err)
	}

	if resp.StatusCode >= 400 {
		return nil, fmt.Errorf("请求失败: %s, body: %s", resp.Status, string(respBody))
	}

	pm.UpdateLastSeen(addr)
	return respBody, nil
}

// BroadcastToAll 向所有节点广播（忽略错误）
func (pm *PeerManager) BroadcastToAll(method, path string, body interface{}) {
	peers := pm.GetPeers()
	var wg sync.WaitGroup
	for _, peer := range peers {
		wg.Add(1)
		go func(addr string) {
			defer wg.Done()
			_, err := pm.SendRequest(addr, method, path, body)
			if err != nil {
				pm.logger.Debug("广播失败", "peer", addr, "error", err)
			} else {
				pm.logger.Debug("广播成功", "peer", addr, "path", path)
			}
		}(peer.Addr)
	}
	wg.Wait()
}
