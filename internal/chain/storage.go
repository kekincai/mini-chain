// Package chain 提供区块链数据持久化功能
package chain

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
)

// Storage 处理区块链数据的持久化
type Storage struct {
	dataDir string
}

// NewStorage 创建存储实例
func NewStorage(dataDir string) (*Storage, error) {
	// 确保数据目录存在
	if err := os.MkdirAll(dataDir, 0755); err != nil {
		return nil, fmt.Errorf("创建数据目录失败: %w", err)
	}
	return &Storage{dataDir: dataDir}, nil
}

// chainPath 返回链数据文件路径
func (s *Storage) chainPath() string {
	return filepath.Join(s.dataDir, "chain.json")
}

// statePath 返回状态数据文件路径
func (s *Storage) statePath() string {
	return filepath.Join(s.dataDir, "state.json")
}

// mempoolPath 返回交易池数据文件路径
func (s *Storage) mempoolPath() string {
	return filepath.Join(s.dataDir, "mempool.json")
}

// SaveChain 保存区块链到文件（原子写入）
func (s *Storage) SaveChain(chain *Chain) error {
	data, err := json.MarshalIndent(chain, "", "  ")
	if err != nil {
		return fmt.Errorf("序列化链失败: %w", err)
	}
	return s.atomicWrite(s.chainPath(), data)
}

// LoadChain 从文件加载区块链
func (s *Storage) LoadChain() (*Chain, error) {
	data, err := os.ReadFile(s.chainPath())
	if err != nil {
		if os.IsNotExist(err) {
			return nil, nil // 文件不存在，返回 nil
		}
		return nil, fmt.Errorf("读取链文件失败: %w", err)
	}

	var chain Chain
	if err := json.Unmarshal(data, &chain); err != nil {
		return nil, fmt.Errorf("解析链数据失败: %w", err)
	}
	return &chain, nil
}

// SaveState 保存状态到文件
func (s *Storage) SaveState(state *State) error {
	data, err := state.ToJSON()
	if err != nil {
		return fmt.Errorf("序列化状态失败: %w", err)
	}
	return s.atomicWrite(s.statePath(), data)
}

// LoadState 从文件加载状态
func (s *Storage) LoadState() (*State, error) {
	data, err := os.ReadFile(s.statePath())
	if err != nil {
		if os.IsNotExist(err) {
			return nil, nil
		}
		return nil, fmt.Errorf("读取状态文件失败: %w", err)
	}
	return StateFromJSON(data)
}

// SaveMempool 保存交易池到文件
func (s *Storage) SaveMempool(mempool *Mempool) error {
	txs := mempool.GetAllTxs()
	data, err := json.MarshalIndent(txs, "", "  ")
	if err != nil {
		return fmt.Errorf("序列化交易池失败: %w", err)
	}
	return s.atomicWrite(s.mempoolPath(), data)
}

// LoadMempool 从文件加载交易池
func (s *Storage) LoadMempool() ([]*Tx, error) {
	data, err := os.ReadFile(s.mempoolPath())
	if err != nil {
		if os.IsNotExist(err) {
			return nil, nil
		}
		return nil, fmt.Errorf("读取交易池文件失败: %w", err)
	}

	var txs []*Tx
	if err := json.Unmarshal(data, &txs); err != nil {
		return nil, fmt.Errorf("解析交易池数据失败: %w", err)
	}
	return txs, nil
}

// atomicWrite 原子写入文件（先写临时文件再重命名）
func (s *Storage) atomicWrite(path string, data []byte) error {
	tmpPath := path + ".tmp"
	if err := os.WriteFile(tmpPath, data, 0644); err != nil {
		return fmt.Errorf("写入临时文件失败: %w", err)
	}
	if err := os.Rename(tmpPath, path); err != nil {
		os.Remove(tmpPath) // 清理临时文件
		return fmt.Errorf("重命名文件失败: %w", err)
	}
	return nil
}

// Exists 检查链数据是否存在
func (s *Storage) Exists() bool {
	_, err := os.Stat(s.chainPath())
	return err == nil
}
