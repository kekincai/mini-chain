// Package wallet 提供 Ed25519 密钥对生成和地址管理
package wallet

import (
	"crypto/ed25519"
	"crypto/rand"
	"encoding/base64"
	"fmt"
)

// Address 是账户地址，使用 base64 编码的公钥
type Address string

// Wallet 包含 Ed25519 密钥对和对应地址
type Wallet struct {
	PrivateKey ed25519.PrivateKey
	PublicKey  ed25519.PublicKey
	Address    Address
}

// NewWallet 生成新的钱包（密钥对）
func NewWallet() (*Wallet, error) {
	pub, priv, err := ed25519.GenerateKey(rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("生成密钥对失败: %w", err)
	}
	return &Wallet{
		PrivateKey: priv,
		PublicKey:  pub,
		Address:    PubKeyToAddress(pub),
	}, nil
}

// FromPrivateKey 从私钥恢复钱包
func FromPrivateKey(privKeyBase64 string) (*Wallet, error) {
	privBytes, err := base64.StdEncoding.DecodeString(privKeyBase64)
	if err != nil {
		return nil, fmt.Errorf("解码私钥失败: %w", err)
	}
	if len(privBytes) != ed25519.PrivateKeySize {
		return nil, fmt.Errorf("私钥长度错误: 期望 %d, 实际 %d", ed25519.PrivateKeySize, len(privBytes))
	}
	priv := ed25519.PrivateKey(privBytes)
	pub := priv.Public().(ed25519.PublicKey)
	return &Wallet{
		PrivateKey: priv,
		PublicKey:  pub,
		Address:    PubKeyToAddress(pub),
	}, nil
}

// PubKeyToAddress 将公钥转换为地址
func PubKeyToAddress(pub ed25519.PublicKey) Address {
	return Address(base64.StdEncoding.EncodeToString(pub))
}

// AddressToPubKey 将地址转换回公钥字节
func AddressToPubKey(addr Address) ([]byte, error) {
	return base64.StdEncoding.DecodeString(string(addr))
}

// Sign 使用私钥签名消息
func (w *Wallet) Sign(message []byte) []byte {
	return ed25519.Sign(w.PrivateKey, message)
}

// Verify 验证签名
func Verify(pubKey []byte, message, sig []byte) bool {
	if len(pubKey) != ed25519.PublicKeySize {
		return false
	}
	return ed25519.Verify(pubKey, message, sig)
}

// PrivateKeyBase64 返回 base64 编码的私钥
func (w *Wallet) PrivateKeyBase64() string {
	return base64.StdEncoding.EncodeToString(w.PrivateKey)
}

// PublicKeyBase64 返回 base64 编码的公钥
func (w *Wallet) PublicKeyBase64() string {
	return base64.StdEncoding.EncodeToString(w.PublicKey)
}
