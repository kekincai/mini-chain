// Package chain 提供区块和交易验证功能
package chain

import (
	"fmt"
	"mini-chain/internal/wallet"
)

// BlockReward 区块奖励（coinbase 金额）
const BlockReward uint64 = 50

// VerifyTx 验证单笔交易（不检查状态）
func VerifyTx(tx *Tx) error {
	// Coinbase 交易特殊处理
	if tx.IsCoinbase() {
		// Genesis 的 coinbase 金额可以不同，这里不强制检查
		return nil
	}

	// 验证公钥与地址匹配
	expectedAddr := wallet.PubKeyToAddress(tx.PubKey)
	if expectedAddr != tx.From {
		return fmt.Errorf("公钥与地址不匹配: 期望 %s, 实际 %s", tx.From, expectedAddr)
	}

	// 验证签名
	if !wallet.Verify(tx.PubKey, tx.SignBytes(), tx.Sig) {
		return fmt.Errorf("签名验证失败")
	}

	return nil
}

// VerifyTxAgainstState 验证交易是否可以应用到当前状态
func VerifyTxAgainstState(tx *Tx, state *State) error {
	// 先验证交易本身
	if err := VerifyTx(tx); err != nil {
		return err
	}

	// Coinbase 不需要检查状态
	if tx.IsCoinbase() {
		return nil
	}

	// 检查 nonce
	acc := state.GetAccount(tx.From)
	expectedNonce := acc.Nonce + 1
	if tx.Nonce != expectedNonce {
		return fmt.Errorf("nonce 错误: 期望 %d, 实际 %d", expectedNonce, tx.Nonce)
	}

	// 检查余额
	if acc.Balance < tx.Amount {
		return fmt.Errorf("余额不足: 余额 %d, 转账 %d", acc.Balance, tx.Amount)
	}

	return nil
}

// VerifyBlock 验证区块（包括 PoW 和所有交易）
func VerifyBlock(block *Block, prevBlock *Block, state *State) error {
	// Genesis 区块特殊处理
	if block.Height == 0 {
		return nil
	}

	// 验证高度
	if block.Height != prevBlock.Height+1 {
		return fmt.Errorf("高度错误: 期望 %d, 实际 %d", prevBlock.Height+1, block.Height)
	}

	// 验证 PrevHash
	if block.PrevHash != prevBlock.Hash {
		return fmt.Errorf("PrevHash 错误: 期望 %s, 实际 %s", prevBlock.Hash, block.PrevHash)
	}

	// 验证 PoW
	if !CheckPoW(block) {
		return fmt.Errorf("PoW 验证失败")
	}

	// 验证区块哈希
	computedHash := block.ComputeHash()
	if block.Hash != computedHash {
		return fmt.Errorf("区块哈希错误: 期望 %s, 实际 %s", computedHash, block.Hash)
	}

	// 验证 MerkleRoot
	computedMerkle := block.ComputeMerkleRoot()
	if block.MerkleRoot != computedMerkle {
		return fmt.Errorf("MerkleRoot 错误: 期望 %s, 实际 %s", computedMerkle, block.MerkleRoot)
	}

	// 验证必须有且仅有一个 coinbase 交易（第一笔）
	if len(block.Txs) == 0 {
		return fmt.Errorf("区块必须包含 coinbase 交易")
	}
	if !block.Txs[0].IsCoinbase() {
		return fmt.Errorf("第一笔交易必须是 coinbase")
	}
	for i := 1; i < len(block.Txs); i++ {
		if block.Txs[i].IsCoinbase() {
			return fmt.Errorf("只能有一笔 coinbase 交易")
		}
	}

	// 验证所有交易（使用状态副本）
	tempState := state.Clone()
	for i, tx := range block.Txs {
		if err := VerifyTxAgainstState(&tx, tempState); err != nil {
			return fmt.Errorf("交易 %d 验证失败: %w", i, err)
		}
		// 应用交易到临时状态
		ApplyTx(&tx, tempState)
	}

	return nil
}

// ApplyTx 将交易应用到状态
func ApplyTx(tx *Tx, state *State) {
	if tx.IsCoinbase() {
		// Coinbase: 给接收方增加奖励
		toAcc := state.GetAccount(tx.To)
		state.SetAccount(tx.To, &Account{
			Balance: toAcc.Balance + tx.Amount,
			Nonce:   toAcc.Nonce,
		})
		return
	}

	// 普通交易: 扣款、加款、更新 nonce
	fromAcc := state.GetAccount(tx.From)
	toAcc := state.GetAccount(tx.To)

	state.SetAccount(tx.From, &Account{
		Balance: fromAcc.Balance - tx.Amount,
		Nonce:   tx.Nonce,
	})

	state.SetAccount(tx.To, &Account{
		Balance: toAcc.Balance + tx.Amount,
		Nonce:   toAcc.Nonce,
	})
}

// ApplyBlock 将区块应用到状态
func ApplyBlock(block *Block, state *State) {
	for _, tx := range block.Txs {
		ApplyTx(&tx, state)
	}
}
