package chain

import (
	"testing"
	"time"

	"mini-chain/internal/wallet"
)

func TestVerifyTxSignature(t *testing.T) {
	// 创建钱包
	w, err := wallet.NewWallet()
	if err != nil {
		t.Fatalf("创建钱包失败: %v", err)
	}

	// 创建交易
	tx := &Tx{
		From:      w.Address,
		To:        "recipient_address",
		Amount:    100,
		Nonce:     1,
		PubKey:    w.PublicKey,
		Timestamp: time.Now().Unix(),
	}

	// 签名
	tx.Sig = w.Sign(tx.SignBytes())
	tx.ID = tx.ComputeID()

	// 验证应该通过
	if err := VerifyTx(tx); err != nil {
		t.Errorf("有效交易验证失败: %v", err)
	}

	// 篡改金额后验证应该失败
	tx.Amount = 200
	if err := VerifyTx(tx); err == nil {
		t.Error("篡改后的交易应该验证失败")
	}
}

func TestVerifyTxAgainstState(t *testing.T) {
	// 创建钱包
	w, err := wallet.NewWallet()
	if err != nil {
		t.Fatalf("创建钱包失败: %v", err)
	}

	// 创建状态
	state := NewState()
	state.SetAccount(w.Address, &Account{Balance: 1000, Nonce: 0})

	// 创建有效交易
	tx := &Tx{
		From:      w.Address,
		To:        "recipient",
		Amount:    100,
		Nonce:     1, // 期望 nonce = 0 + 1
		PubKey:    w.PublicKey,
		Timestamp: time.Now().Unix(),
	}
	tx.Sig = w.Sign(tx.SignBytes())
	tx.ID = tx.ComputeID()

	// 验证应该通过
	if err := VerifyTxAgainstState(tx, state); err != nil {
		t.Errorf("有效交易验证失败: %v", err)
	}

	// 测试 nonce 错误
	tx2 := &Tx{
		From:      w.Address,
		To:        "recipient",
		Amount:    100,
		Nonce:     5, // 错误的 nonce
		PubKey:    w.PublicKey,
		Timestamp: time.Now().Unix(),
	}
	tx2.Sig = w.Sign(tx2.SignBytes())
	if err := VerifyTxAgainstState(tx2, state); err == nil {
		t.Error("nonce 错误的交易应该验证失败")
	}

	// 测试余额不足
	tx3 := &Tx{
		From:      w.Address,
		To:        "recipient",
		Amount:    2000, // 超过余额
		Nonce:     1,
		PubKey:    w.PublicKey,
		Timestamp: time.Now().Unix(),
	}
	tx3.Sig = w.Sign(tx3.SignBytes())
	if err := VerifyTxAgainstState(tx3, state); err == nil {
		t.Error("余额不足的交易应该验证失败")
	}
}

func TestStateApplyTx(t *testing.T) {
	// 创建钱包
	sender, _ := wallet.NewWallet()
	receiver, _ := wallet.NewWallet()

	// 创建状态
	state := NewState()
	state.SetAccount(sender.Address, &Account{Balance: 1000, Nonce: 0})

	// 创建并应用交易
	tx := &Tx{
		From:      sender.Address,
		To:        receiver.Address,
		Amount:    100,
		Nonce:     1,
		PubKey:    sender.PublicKey,
		Timestamp: time.Now().Unix(),
	}
	tx.Sig = sender.Sign(tx.SignBytes())

	ApplyTx(tx, state)

	// 验证余额变化
	senderAcc := state.GetAccount(sender.Address)
	if senderAcc.Balance != 900 {
		t.Errorf("发送方余额错误: 期望 900, 实际 %d", senderAcc.Balance)
	}
	if senderAcc.Nonce != 1 {
		t.Errorf("发送方 nonce 错误: 期望 1, 实际 %d", senderAcc.Nonce)
	}

	receiverAcc := state.GetAccount(receiver.Address)
	if receiverAcc.Balance != 100 {
		t.Errorf("接收方余额错误: 期望 100, 实际 %d", receiverAcc.Balance)
	}
}

func TestCoinbaseTx(t *testing.T) {
	state := NewState()
	minerAddr := wallet.Address("miner_address")

	// 创建 coinbase 交易
	coinbase := &Tx{
		From:      "",
		To:        minerAddr,
		Amount:    BlockReward,
		Nonce:     0,
		Timestamp: time.Now().Unix(),
	}
	coinbase.ID = coinbase.ComputeID()

	// 验证 coinbase
	if err := VerifyTx(coinbase); err != nil {
		t.Errorf("coinbase 验证失败: %v", err)
	}

	// 应用 coinbase
	ApplyTx(coinbase, state)

	minerAcc := state.GetAccount(minerAddr)
	if minerAcc.Balance != BlockReward {
		t.Errorf("矿工余额错误: 期望 %d, 实际 %d", BlockReward, minerAcc.Balance)
	}
}
