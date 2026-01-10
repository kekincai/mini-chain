package wallet

import (
	"testing"
)

func TestNewWallet(t *testing.T) {
	w, err := NewWallet()
	if err != nil {
		t.Fatalf("创建钱包失败: %v", err)
	}

	if w.PrivateKey == nil {
		t.Error("私钥不应为空")
	}
	if w.PublicKey == nil {
		t.Error("公钥不应为空")
	}
	if w.Address == "" {
		t.Error("地址不应为空")
	}

	// 验证地址与公钥对应
	expectedAddr := PubKeyToAddress(w.PublicKey)
	if w.Address != expectedAddr {
		t.Errorf("地址不匹配: 期望 %s, 实际 %s", expectedAddr, w.Address)
	}
}

func TestFromPrivateKey(t *testing.T) {
	// 先创建一个钱包
	original, err := NewWallet()
	if err != nil {
		t.Fatalf("创建钱包失败: %v", err)
	}

	// 从私钥恢复
	restored, err := FromPrivateKey(original.PrivateKeyBase64())
	if err != nil {
		t.Fatalf("从私钥恢复失败: %v", err)
	}

	// 验证地址相同
	if original.Address != restored.Address {
		t.Errorf("恢复的地址不匹配: 期望 %s, 实际 %s", original.Address, restored.Address)
	}
}

func TestSignAndVerify(t *testing.T) {
	w, err := NewWallet()
	if err != nil {
		t.Fatalf("创建钱包失败: %v", err)
	}

	message := []byte("Hello, Blockchain!")
	sig := w.Sign(message)

	// 验证签名
	if !Verify(w.PublicKey, message, sig) {
		t.Error("签名验证失败")
	}

	// 篡改消息后验证应该失败
	tamperedMessage := []byte("Hello, Blockchain?")
	if Verify(w.PublicKey, tamperedMessage, sig) {
		t.Error("篡改后的消息不应该验证通过")
	}
}

func TestAddressToPubKey(t *testing.T) {
	w, err := NewWallet()
	if err != nil {
		t.Fatalf("创建钱包失败: %v", err)
	}

	// 地址转回公钥
	pubKeyBytes, err := AddressToPubKey(w.Address)
	if err != nil {
		t.Fatalf("地址转公钥失败: %v", err)
	}

	// 验证公钥相同
	if len(pubKeyBytes) != len(w.PublicKey) {
		t.Errorf("公钥长度不匹配: 期望 %d, 实际 %d", len(w.PublicKey), len(pubKeyBytes))
	}
	for i := range pubKeyBytes {
		if pubKeyBytes[i] != w.PublicKey[i] {
			t.Errorf("公钥字节 %d 不匹配", i)
			break
		}
	}
}
