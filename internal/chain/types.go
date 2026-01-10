// Package chain 提供区块链核心数据结构和逻辑
package chain

import (
	"crypto/sha256"
	"encoding/binary"
	"encoding/hex"
	"encoding/json"
	"mini-chain/internal/wallet"
)

// Tx 表示一笔交易（Account Model）
type Tx struct {
	ID        string         `json:"id"`        // hex(sha256(canonical_tx_bytes))
	From      wallet.Address `json:"from"`      // 发送方地址，coinbase 为空
	To        wallet.Address `json:"to"`        // 接收方地址
	Amount    uint64         `json:"amount"`    // 转账金额
	Nonce     uint64         `json:"nonce"`     // 发送方的 nonce，严格递增
	PubKey    []byte         `json:"pubKey"`    // 发送方公钥（用于验证签名）
	Sig       []byte         `json:"sig"`       // Ed25519 签名
	Timestamp int64          `json:"timestamp"` // 交易创建时间戳
}

// SignBytes 返回用于签名的确定性字节序列
// 使用固定顺序的二进制编码，避免 JSON map 顺序不确定问题
func (tx *Tx) SignBytes() []byte {
	// 格式: From(变长) + To(变长) + Amount(8) + Nonce(8) + Timestamp(8)
	buf := make([]byte, 0, 256)

	// From 地址（带长度前缀）
	fromBytes := []byte(tx.From)
	buf = binary.BigEndian.AppendUint32(buf, uint32(len(fromBytes)))
	buf = append(buf, fromBytes...)

	// To 地址（带长度前缀）
	toBytes := []byte(tx.To)
	buf = binary.BigEndian.AppendUint32(buf, uint32(len(toBytes)))
	buf = append(buf, toBytes...)

	// Amount, Nonce, Timestamp（固定 8 字节）
	buf = binary.BigEndian.AppendUint64(buf, tx.Amount)
	buf = binary.BigEndian.AppendUint64(buf, tx.Nonce)
	buf = binary.BigEndian.AppendUint64(buf, uint64(tx.Timestamp))

	return buf
}

// ComputeID 计算交易 ID
func (tx *Tx) ComputeID() string {
	data := append(tx.SignBytes(), tx.PubKey...)
	data = append(data, tx.Sig...)
	hash := sha256.Sum256(data)
	return hex.EncodeToString(hash[:])
}

// IsCoinbase 判断是否为 coinbase 交易
func (tx *Tx) IsCoinbase() bool {
	return tx.From == "" && tx.Nonce == 0 && tx.Sig == nil
}

// Block 表示一个区块
type Block struct {
	Height     uint64 `json:"height"`     // 区块高度
	PrevHash   string `json:"prevHash"`   // 前一区块哈希（hex）
	Hash       string `json:"hash"`       // 本区块哈希（hex）
	Timestamp  int64  `json:"timestamp"`  // 出块时间戳
	Nonce      uint64 `json:"nonce"`      // PoW nonce
	Difficulty uint32 `json:"difficulty"` // 难度（前导零位数）
	MerkleRoot string `json:"merkleRoot"` // 交易 Merkle 根
	Txs        []Tx   `json:"txs"`        // 区块内交易列表
}

// HeaderBytes 返回用于计算区块哈希的头部字节
func (b *Block) HeaderBytes() []byte {
	buf := make([]byte, 0, 256)

	// Height(8) + Timestamp(8) + Nonce(8) + Difficulty(4)
	buf = binary.BigEndian.AppendUint64(buf, b.Height)
	buf = binary.BigEndian.AppendUint64(buf, uint64(b.Timestamp))
	buf = binary.BigEndian.AppendUint64(buf, b.Nonce)
	buf = binary.BigEndian.AppendUint32(buf, b.Difficulty)

	// PrevHash（变长）
	prevHashBytes := []byte(b.PrevHash)
	buf = binary.BigEndian.AppendUint32(buf, uint32(len(prevHashBytes)))
	buf = append(buf, prevHashBytes...)

	// MerkleRoot（变长）
	merkleBytes := []byte(b.MerkleRoot)
	buf = binary.BigEndian.AppendUint32(buf, uint32(len(merkleBytes)))
	buf = append(buf, merkleBytes...)

	return buf
}

// ComputeHash 计算区块哈希
func (b *Block) ComputeHash() string {
	hash := sha256.Sum256(b.HeaderBytes())
	return hex.EncodeToString(hash[:])
}

// ComputeMerkleRoot 计算交易的 Merkle 根（简化版：拼接所有 txid 后哈希）
func (b *Block) ComputeMerkleRoot() string {
	if len(b.Txs) == 0 {
		return ""
	}
	var data []byte
	for _, tx := range b.Txs {
		data = append(data, []byte(tx.ID)...)
	}
	hash := sha256.Sum256(data)
	return hex.EncodeToString(hash[:])
}

// Chain 表示区块链
type Chain struct {
	Blocks []Block `json:"blocks"`
}

// Account 表示账户状态
type Account struct {
	Balance uint64 `json:"balance"` // 余额
	Nonce   uint64 `json:"nonce"`   // 最后使用的 nonce
}

// State 表示全局状态（所有账户）
type State struct {
	Accounts map[wallet.Address]*Account `json:"accounts"`
}

// NewState 创建空状态
func NewState() *State {
	return &State{
		Accounts: make(map[wallet.Address]*Account),
	}
}

// Clone 深拷贝状态
func (s *State) Clone() *State {
	newState := NewState()
	for addr, acc := range s.Accounts {
		newState.Accounts[addr] = &Account{
			Balance: acc.Balance,
			Nonce:   acc.Nonce,
		}
	}
	return newState
}

// GetAccount 获取账户，不存在则返回零值账户
func (s *State) GetAccount(addr wallet.Address) *Account {
	if acc, ok := s.Accounts[addr]; ok {
		return acc
	}
	return &Account{Balance: 0, Nonce: 0}
}

// SetAccount 设置账户状态
func (s *State) SetAccount(addr wallet.Address, acc *Account) {
	s.Accounts[addr] = acc
}

// ToJSON 序列化为 JSON
func (s *State) ToJSON() ([]byte, error) {
	return json.MarshalIndent(s, "", "  ")
}

// StateFromJSON 从 JSON 反序列化
func StateFromJSON(data []byte) (*State, error) {
	var s State
	if err := json.Unmarshal(data, &s); err != nil {
		return nil, err
	}
	if s.Accounts == nil {
		s.Accounts = make(map[wallet.Address]*Account)
	}
	return &s, nil
}
