# Sentinel Vault 🛡️

**Sentinel Vault** is a decentralized "Dead Man's Switch" application built on the Stacks blockchain. It allows users to securely lock their **STX** and **SIP-010 Tokens** in a non-custodial vault that can only be accessed by a designated beneficiary if the owner fails to "ping" (prove life) within a specified timeframe.

## 🏆 Stacks Builder Challenge
This project was built for the **Stacks + WalletConnect Builder Challenge**.

## ✨ Features

- **🛡️ Secure Vaults**: Lock assets in a smart contract that you control.
- **⏱️ Dead Man's Switch**: Usage-based heartbeat system. If you don't "Ping" your vault before the timeout, it unlocks for your beneficiary.
- **💰 Multi-Asset Support**: Full support for native **STX** and any **SIP-010** fungible token.
- **👻 Non-Custodial**: Withdraw your funds at any time while you are active.
- **🎨 Cypherpunk UI**: A premium, dark-mode aesthetic built with Tailwind CSS and Framer Motion.

## 🛠️ Tech Stack

- **Blockchain**: Stacks (Clarity Smart Contracts)
- **Frontend**: Next.js 16 (App Router)
- **Styling**: Tailwind CSS v4, Lucide React
- **Integration**: Stacks.js v7, Reown AppKit (WalletConnect)

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- A Stacks Wallet (Leather, Xverse)
- Stacks Testnet STX (for testing)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Goodnessmbakara/SentinelVault.git
   cd SentinelVault
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Run the development server:**
   ```bash
   npm run dev
   ```

4. **Open in Browser:**
   Navigate to [http://localhost:3000](http://localhost:3000).

## 📜 Smart Contract

The core logic resides in `contracts/sentinel-vault.clar`.

- **`deposit` / `deposit-token`**: Create a vault.
- **`ping` / `ping-token`**: Reset the inactivity timer.
- **`withdraw` / `withdraw-token`**: Owner retrieves funds.
- **`claim` / `claim-token`**: Beneficiary retrieves funds after timeout.

## 🤝 Contributing

Contributions are welcome! Please open an issue or submit a pull request.

## 📄 License

This project is open-source and available under the MIT License.
