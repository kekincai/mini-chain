// Package chain 提供 PoW（工作量证明）相关功能
package chain

import (
	"crypto/sha256"
	"encoding/hex"
)

// DefaultDifficulty 默认难度（前导零位数）
const DefaultDifficulty uint32 = 16

// CheckPoW 验证区块是否满足 PoW 条件
// 检查区块哈希的二进制表示是否有足够的前导零
func CheckPoW(block *Block) bool {
	// Genesis 区块不需要验证 PoW
	if block.Height == 0 {
		return true
	}

	hash := block.ComputeHash()
	return HasLeadingZeros(hash, block.Difficulty)
}

// HasLeadingZeros 检查十六进制哈希是否有指定数量的前导零位
func HasLeadingZeros(hashHex string, zeroBits uint32) bool {
	hashBytes, err := hex.DecodeString(hashHex)
	if err != nil {
		return false
	}

	// 检查每个字节的位
	bitsChecked := uint32(0)
	for _, b := range hashBytes {
		for i := 7; i >= 0; i-- {
			if bitsChecked >= zeroBits {
				return true
			}
			if (b>>i)&1 != 0 {
				return false // 发现非零位
			}
			bitsChecked++
		}
	}
	return bitsChecked >= zeroBits
}

// MineBlock 挖矿：寻找满足难度要求的 nonce
// 返回找到的 nonce 和对应的哈希
func MineBlock(block *Block) (uint64, string) {
	block.Nonce = 0
	for {
		hash := block.ComputeHash()
		if HasLeadingZeros(hash, block.Difficulty) {
			return block.Nonce, hash
		}
		block.Nonce++
		// 防止溢出（实际不太可能发生）
		if block.Nonce == 0 {
			break
		}
	}
	return 0, ""
}

// CalculateBlockHash 计算区块哈希
func CalculateBlockHash(block *Block) string {
	data := block.HeaderBytes()
	hash := sha256.Sum256(data)
	return hex.EncodeToString(hash[:])
}
