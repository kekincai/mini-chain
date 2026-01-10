// Package chain 提供交易池（Mempool）功能
package chain

import (
	"fmt"
	"sort"
	"sync"
)

// Mempool 交易池，存储待打包的交易
type Mempool struct {
	mu  sync.RWMutex
	txs map[string]*Tx // txID -> Tx
}

// NewMempool 创建新的交易池
func NewMempool() *Mempool {
	return &Mempool{
		txs: make(map[string]*Tx),
	}
}

// AddTx 添加交易到池中（需要先验证）
func (m *Mempool) AddTx(tx *Tx, state *State) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	// 检查是否已存在
	if _, exists := m.txs[tx.ID]; exists {
		return nil // 已存在，静默忽略
	}

	// 验证交易
	if err := VerifyTxAgainstState(tx, state); err != nil {
		return fmt.Errorf("交易验证失败: %w", err)
	}

	m.txs[tx.ID] = tx
	return nil
}

// RemoveTx 从池中移除交易
func (m *Mempool) RemoveTx(txID string) {
	m.mu.Lock()
	defer m.mu.Unlock()
	delete(m.txs, txID)
}

// RemoveTxs 批量移除交易
func (m *Mempool) RemoveTxs(txIDs []string) {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, id := range txIDs {
		delete(m.txs, id)
	}
}

// GetTx 获取指定交易
func (m *Mempool) GetTx(txID string) *Tx {
	m.mu.RLock()
	defer m.mu.RUnlock()
	return m.txs[txID]
}

// HasTx 检查交易是否存在
func (m *Mempool) HasTx(txID string) bool {
	m.mu.RLock()
	defer m.mu.RUnlock()
	_, exists := m.txs[txID]
	return exists
}

// SelectTxs 选择交易用于打包（按时间戳排序，同一发送方按 nonce 排序）
func (m *Mempool) SelectTxs(maxN int, state *State) []*Tx {
	m.mu.RLock()
	defer m.mu.RUnlock()

	// 收集所有交易
	allTxs := make([]*Tx, 0, len(m.txs))
	for _, tx := range m.txs {
		allTxs = append(allTxs, tx)
	}

	// 按时间戳排序
	sort.Slice(allTxs, func(i, j int) bool {
		if allTxs[i].Timestamp != allTxs[j].Timestamp {
			return allTxs[i].Timestamp < allTxs[j].Timestamp
		}
		// 同一发送方按 nonce 排序
		if allTxs[i].From == allTxs[j].From {
			return allTxs[i].Nonce < allTxs[j].Nonce
		}
		return allTxs[i].ID < allTxs[j].ID
	})

	// 选择可以应用的交易
	tempState := state.Clone()
	selected := make([]*Tx, 0, maxN)

	for _, tx := range allTxs {
		if len(selected) >= maxN {
			break
		}
		// 验证交易是否可以应用
		if err := VerifyTxAgainstState(tx, tempState); err != nil {
			continue // 跳过无法应用的交易
		}
		// 应用到临时状态
		ApplyTx(tx, tempState)
		selected = append(selected, tx)
	}

	return selected
}

// GetAllTxs 获取所有交易（用于同步）
func (m *Mempool) GetAllTxs() []*Tx {
	m.mu.RLock()
	defer m.mu.RUnlock()

	txs := make([]*Tx, 0, len(m.txs))
	for _, tx := range m.txs {
		txs = append(txs, tx)
	}
	return txs
}

// Size 返回交易池大小
func (m *Mempool) Size() int {
	m.mu.RLock()
	defer m.mu.RUnlock()
	return len(m.txs)
}

// Clear 清空交易池
func (m *Mempool) Clear() {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.txs = make(map[string]*Tx)
}
