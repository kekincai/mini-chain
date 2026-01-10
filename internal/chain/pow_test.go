package chain

import (
	"testing"
)

func TestHasLeadingZeros(t *testing.T) {
	tests := []struct {
		hash     string
		zeroBits uint32
		expected bool
	}{
		{"0000000000000000000000000000000000000000000000000000000000000000", 256, true},
		{"0000ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff", 16, true},
		{"0000ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff", 17, false},
		{"00ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff", 8, true},
		{"00ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff", 9, false},
		{"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff", 0, true},
		{"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff", 1, false},
	}

	for _, tt := range tests {
		result := HasLeadingZeros(tt.hash, tt.zeroBits)
		if result != tt.expected {
			t.Errorf("HasLeadingZeros(%s, %d) = %v, want %v", tt.hash, tt.zeroBits, result, tt.expected)
		}
	}
}

func TestCheckPoW(t *testing.T) {
	// Genesis 区块应该总是通过
	genesis := &Block{Height: 0}
	if !CheckPoW(genesis) {
		t.Error("Genesis block should always pass PoW check")
	}
}

func TestMineBlock(t *testing.T) {
	block := &Block{
		Height:     1,
		PrevHash:   "0000000000000000000000000000000000000000000000000000000000000000",
		Timestamp:  1234567890,
		Difficulty: 8, // 低难度，快速测试
		MerkleRoot: "",
	}

	nonce, hash := MineBlock(block)
	block.Nonce = nonce
	block.Hash = hash

	if !HasLeadingZeros(hash, block.Difficulty) {
		t.Errorf("Mined block hash %s does not meet difficulty %d", hash, block.Difficulty)
	}
}
