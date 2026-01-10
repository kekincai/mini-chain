// Package chain 提供区块链服务（核心业务逻辑）
package chain

import (
	"fmt"
	"log/slog"
	"sync"
	"time"

	"mini-chain/internal/wallet"
)

// Service 区块链服务，管理链、状态和交易池
type Service struct {
	mu         sync.RWMutex
	chain      *Chain
	state      *State
	mempool    *Mempool
	storage    *Storage
	difficulty uint32
	logger     *slog.Logger
}

// NewService 创建区块链服务
func NewService(storage *Storage, difficulty uint32, logger *slog.Logger) *Service {
	return &Service{
		chain:      &Chain{Blocks: []Block{}},
		state:      NewState(),
		mempool:    NewMempool(),
		storage:    storage,
		difficulty: difficulty,
		logger:     logger,
	}
}

// Initialize 初始化服务（加载或创建 genesis）
func (s *Service) Initialize(faucetAddr wallet.Address, faucetAmount uint64) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	// 尝试从存储加载
	chain, err := s.storage.LoadChain()
	if err != nil {
		return fmt.Errorf("加载链失败: %w", err)
	}

	if chain != nil && len(chain.Blocks) > 0 {
		s.chain = chain
		// 从 genesis 重放状态
		s.state = NewState()
		for _, block := range s.chain.Blocks {
			ApplyBlock(&block, s.state)
		}
		s.logger.Info("从存储加载链", "height", len(s.chain.Blocks)-1)
		return nil
	}

	// 创建 genesis 区块
	genesis := s.createGenesisBlock(faucetAddr, faucetAmount)
	s.chain.Blocks = append(s.chain.Blocks, genesis)
	ApplyBlock(&genesis, s.state)

	// 持久化
	if err := s.storage.SaveChain(s.chain); err != nil {
		return fmt.Errorf("保存链失败: %w", err)
	}
	if err := s.storage.SaveState(s.state); err != nil {
		return fmt.Errorf("保存状态失败: %w", err)
	}

	s.logger.Info("创建 genesis 区块", "hash", genesis.Hash)
	return nil
}

// InitializeFromChain 从外部链初始化（用于同步）
func (s *Service) InitializeFromChain(chain *Chain) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	if chain == nil || len(chain.Blocks) == 0 {
		return fmt.Errorf("链为空")
	}

	// 验证新链
	newState := NewState()
	for i, block := range chain.Blocks {
		var prevBlock *Block
		if i > 0 {
			prevBlock = &chain.Blocks[i-1]
		}
		if err := VerifyBlock(&block, prevBlock, newState); err != nil {
			return fmt.Errorf("区块 %d 验证失败: %w", i, err)
		}
		ApplyBlock(&block, newState)
	}

	// 切换到新链
	s.chain = chain
	s.state = newState

	// 持久化
	if err := s.storage.SaveChain(s.chain); err != nil {
		return fmt.Errorf("保存链失败: %w", err)
	}
	if err := s.storage.SaveState(s.state); err != nil {
		return fmt.Errorf("保存状态失败: %w", err)
	}

	s.logger.Info("从外部链初始化", "height", len(s.chain.Blocks)-1)
	return nil
}

// createGenesisBlock 创建创世区块
func (s *Service) createGenesisBlock(faucetAddr wallet.Address, faucetAmount uint64) Block {
	// Genesis coinbase 交易
	coinbaseTx := Tx{
		From:      "",
		To:        faucetAddr,
		Amount:    faucetAmount,
		Nonce:     0,
		Timestamp: time.Now().Unix(),
	}
	coinbaseTx.ID = coinbaseTx.ComputeID()

	genesis := Block{
		Height:     0,
		PrevHash:   "0000000000000000000000000000000000000000000000000000000000000000",
		Timestamp:  time.Now().Unix(),
		Nonce:      0,
		Difficulty: s.difficulty,
		Txs:        []Tx{coinbaseTx},
	}
	genesis.MerkleRoot = genesis.ComputeMerkleRoot()
	genesis.Hash = genesis.ComputeHash()

	return genesis
}

// GetHeight 获取当前链高度
func (s *Service) GetHeight() uint64 {
	s.mu.RLock()
	defer s.mu.RUnlock()
	if len(s.chain.Blocks) == 0 {
		return 0
	}
	return s.chain.Blocks[len(s.chain.Blocks)-1].Height
}

// GetTip 获取链顶区块
func (s *Service) GetTip() *Block {
	s.mu.RLock()
	defer s.mu.RUnlock()
	if len(s.chain.Blocks) == 0 {
		return nil
	}
	tip := s.chain.Blocks[len(s.chain.Blocks)-1]
	return &tip
}

// GetChain 获取完整链（用于同步）
func (s *Service) GetChain() *Chain {
	s.mu.RLock()
	defer s.mu.RUnlock()
	// 返回副本
	blocks := make([]Block, len(s.chain.Blocks))
	copy(blocks, s.chain.Blocks)
	return &Chain{Blocks: blocks}
}

// GetState 获取当前状态
func (s *Service) GetState() *State {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return s.state.Clone()
}

// GetMempool 获取交易池
func (s *Service) GetMempool() *Mempool {
	return s.mempool
}

// AddTx 添加交易到交易池
func (s *Service) AddTx(tx *Tx) error {
	s.mu.RLock()
	state := s.state.Clone()
	s.mu.RUnlock()

	// 计算交易 ID
	if tx.ID == "" {
		tx.ID = tx.ComputeID()
	}

	if err := s.mempool.AddTx(tx, state); err != nil {
		return err
	}

	s.logger.Info("交易已添加到 mempool", "txid", tx.ID, "from", tx.From, "to", tx.To, "amount", tx.Amount)
	return nil
}

// Mine 挖矿：创建新区块
func (s *Service) Mine(minerAddr wallet.Address, maxTxs int) (*Block, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	if len(s.chain.Blocks) == 0 {
		return nil, fmt.Errorf("链未初始化")
	}

	tip := s.chain.Blocks[len(s.chain.Blocks)-1]

	// 创建 coinbase 交易
	coinbaseTx := Tx{
		From:      "",
		To:        minerAddr,
		Amount:    BlockReward,
		Nonce:     0,
		Timestamp: time.Now().Unix(),
	}
	coinbaseTx.ID = coinbaseTx.ComputeID()

	// 从 mempool 选择交易
	selectedTxs := s.mempool.SelectTxs(maxTxs, s.state)
	txs := make([]Tx, 0, len(selectedTxs)+1)
	txs = append(txs, coinbaseTx)
	for _, tx := range selectedTxs {
		txs = append(txs, *tx)
	}

	// 创建新区块
	block := Block{
		Height:     tip.Height + 1,
		PrevHash:   tip.Hash,
		Timestamp:  time.Now().Unix(),
		Difficulty: s.difficulty,
		Txs:        txs,
	}
	block.MerkleRoot = block.ComputeMerkleRoot()

	// 挖矿（寻找有效 nonce）
	s.logger.Info("开始挖矿", "height", block.Height, "txCount", len(txs))
	startTime := time.Now()
	nonce, hash := MineBlock(&block)
	block.Nonce = nonce
	block.Hash = hash
	s.logger.Info("挖矿完成", "height", block.Height, "hash", hash, "duration", time.Since(startTime))

	// 添加区块到链
	s.chain.Blocks = append(s.chain.Blocks, block)
	ApplyBlock(&block, s.state)

	// 从 mempool 移除已打包的交易
	txIDs := make([]string, 0, len(selectedTxs))
	for _, tx := range selectedTxs {
		txIDs = append(txIDs, tx.ID)
	}
	s.mempool.RemoveTxs(txIDs)

	// 持久化
	if err := s.storage.SaveChain(s.chain); err != nil {
		s.logger.Error("保存链失败", "error", err)
	}
	if err := s.storage.SaveState(s.state); err != nil {
		s.logger.Error("保存状态失败", "error", err)
	}

	return &block, nil
}

// AddBlock 添加外部区块（来自网络）
func (s *Service) AddBlock(block *Block) (bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	if len(s.chain.Blocks) == 0 {
		return false, fmt.Errorf("链未初始化")
	}

	tip := s.chain.Blocks[len(s.chain.Blocks)-1]

	// 检查是否已存在
	if block.Hash == tip.Hash {
		return false, nil // 已存在
	}

	// 检查是否是下一个区块
	if block.PrevHash != tip.Hash {
		return false, fmt.Errorf("PrevHash 不匹配，可能需要同步")
	}

	// 验证区块
	if err := VerifyBlock(block, &tip, s.state); err != nil {
		return false, fmt.Errorf("区块验证失败: %w", err)
	}

	// 添加区块
	s.chain.Blocks = append(s.chain.Blocks, *block)
	ApplyBlock(block, s.state)

	// 从 mempool 移除已打包的交易
	txIDs := make([]string, 0, len(block.Txs))
	for _, tx := range block.Txs {
		if !tx.IsCoinbase() {
			txIDs = append(txIDs, tx.ID)
		}
	}
	s.mempool.RemoveTxs(txIDs)

	// 持久化
	if err := s.storage.SaveChain(s.chain); err != nil {
		s.logger.Error("保存链失败", "error", err)
	}
	if err := s.storage.SaveState(s.state); err != nil {
		s.logger.Error("保存状态失败", "error", err)
	}

	s.logger.Info("添加新区块", "height", block.Height, "hash", block.Hash)
	return true, nil
}

// SyncChain 同步链（采用更长的链）
func (s *Service) SyncChain(newChain *Chain) (bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	if newChain == nil || len(newChain.Blocks) == 0 {
		return false, nil
	}

	// 检查新链是否更长
	if len(newChain.Blocks) <= len(s.chain.Blocks) {
		return false, nil
	}

	// 验证新链
	newState := NewState()
	for i, block := range newChain.Blocks {
		var prevBlock *Block
		if i > 0 {
			prevBlock = &newChain.Blocks[i-1]
		}
		if err := VerifyBlock(&block, prevBlock, newState); err != nil {
			return false, fmt.Errorf("区块 %d 验证失败: %w", i, err)
		}
		ApplyBlock(&block, newState)
	}

	// 切换到新链
	s.chain = newChain
	s.state = newState

	// 持久化
	if err := s.storage.SaveChain(s.chain); err != nil {
		s.logger.Error("保存链失败", "error", err)
	}
	if err := s.storage.SaveState(s.state); err != nil {
		s.logger.Error("保存状态失败", "error", err)
	}

	newHeight := uint64(0)
	if len(s.chain.Blocks) > 0 {
		newHeight = s.chain.Blocks[len(s.chain.Blocks)-1].Height
	}
	s.logger.Info("同步到新链", "height", newHeight)
	return true, nil
}

// HasBlock 检查区块是否存在
func (s *Service) HasBlock(hash string) bool {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for _, block := range s.chain.Blocks {
		if block.Hash == hash {
			return true
		}
	}
	return false
}
