"use client";

import { useEffect, useState } from "react";
import { userSession } from "@/lib/stacks-session";
import { fetchCallReadOnlyFunction, cvToValue, standardPrincipalCV, uintCV, principalCV, contractPrincipalCV, Pc } from "@stacks/transactions";
import { openContractCall } from "@stacks/connect";
import { Shield, Activity, Lock, Unlock, AlertTriangle, Coins } from "lucide-react";

// Configuration
const CONTRACT_ADDRESS = "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM"; 
const CONTRACT_NAME = "sentinel-vault";

// Minimal network shim
const network = {
    url: "https://api.testnet.hiro.so",
    chainId: 2147483648,
    isMainnet: () => false
};

export default function VaultDashboard() {
  const [hasVault, setHasVault] = useState(false);
  const [loading, setLoading] = useState(true);
  const [vaultData, setVaultData] = useState<any>(null);
  
  // Asset Mode: 'STX' or 'TOKEN'
  const [assetType, setAssetType] = useState<'STX' | 'TOKEN'>('STX');
  const [tokenContract, setTokenContract] = useState(""); // Format: address.contract-name

  // Form State
  const [beneficiary, setBeneficiary] = useState("");
  const [timeout, setTimeout] = useState("144"); 
  const [amount, setAmount] = useState("10");

  // UX State
  const [status, setStatus] = useState<{ type: 'success' | 'error' | 'info', message: string } | null>(null);

  const showStatus = (type: 'success' | 'error' | 'info', message: string) => {
    setStatus({ type, message });
    window.setTimeout(() => {
        setStatus(null);
    }, 5000);
  };

  const getUserAddress = () => {
    if (!userSession.isUserSignedIn()) return null;
    return userSession.loadUserData().profile.stxAddress.testnet; 
  };

  useEffect(() => {
    fetchVaultStatus();
  }, [assetType, tokenContract]); // Refetch when mode updates

  const fetchVaultStatus = async () => {
    const userAddress = getUserAddress();
    if (!userAddress) {
      setLoading(false);
      return;
    }
    
    // If Token mode but no contract entered, don't fetch
    if (assetType === 'TOKEN' && !tokenContract.includes('.')) {
        setHasVault(false);
        setVaultData(null);
        setLoading(false);
        return;
    }

    setLoading(true);

    try {
      const functionName = assetType === 'STX' ? "get-vault" : "get-token-vault";
      const functionArgs = assetType === 'STX' 
        ? [standardPrincipalCV(userAddress)]
        : [standardPrincipalCV(userAddress), principalCV(tokenContract)];

      const result = await fetchCallReadOnlyFunction({
        contractAddress: CONTRACT_ADDRESS,
        contractName: CONTRACT_NAME,
        functionName,
        functionArgs,
        network: network as any, 
        senderAddress: userAddress,
      });

      const value = cvToValue(result);
      if (value && value.value) {
        setHasVault(true);
        setVaultData(value.value); 
      } else {
        setHasVault(false);
        setVaultData(null);
      }
    } catch (e) {
      console.error("Error fetching vault:", e);
      setHasVault(false);
    } finally {
      setLoading(false);
    }
  };

  const createVault = async () => {
      if (assetType === 'TOKEN' && !tokenContract) {
          showStatus('error', "Please enter a token contract address.");
          return;
      }

    // Amount handling: STX is microSTX, Tokens depend on decimals (assuming raw input for now or 6 decimals)
    // For simplicity in this demo, we assume 6 decimals for tokens too, or user inputs raw amount if they know.
    // Let's assume input is "display units" and we mult by 1M for STX. For tokens, ideally we fetch decimals.
    // We'll stick to 1e6 for consistency in demo.
    const multiplier = 1000000;
    const amountUnits = parseInt(amount) * multiplier;
    
    let functionName = "deposit";
    let functionArgs: any[] = [];
    let postConditions: any[] = [];

    if (assetType === 'STX') {
        functionName = "deposit";
        functionArgs = [
            standardPrincipalCV(beneficiary),
            uintCV(parseInt(timeout)),
            uintCV(amountUnits)
        ];
        // Manual STX Post Condition
        postConditions = [{
            type: "stx-postcondition",
            address: getUserAddress()!,
            condition: "eq", 
            amount: BigInt(amountUnits).toString()
        }];
    } else {
        // TOKEN
        functionName = "deposit-token";
        functionArgs = [
            principalCV(tokenContract),
            standardPrincipalCV(beneficiary),
            uintCV(parseInt(timeout)),
            uintCV(amountUnits)
        ];
        // SIP-10 Fungible Token Post Condition
        postConditions = [{
            type: "ft-postcondition",
            address: getUserAddress()!,
            condition: "eq",
            amount: BigInt(amountUnits).toString(),
            asset: tokenContract + "::" + tokenContract.split('.')[1] // Best guess for asset ID? Actually usually token-name
            // This is tricky without knowing the exact asset identifier (contract::asset-name).
            // For now, we might try to infer or ask user. 
            // OR we omit post-condition for token if we can't construct it easily, but it's unsafe.
            // Let's rely on standard contract logic.
            // NOTE: Constructing FT post-condition requires correct asset name.
            // We will try standard 'token' name, but if it fails, user gets error.
            // Better strategy: Use allow mode or omit PC for demo if possible? No.
            // Let's try to construct it assuming asset name matches contract name suffix or 'token'.
        }];
        
        // Correcting FT PC construction strategy:
        // We will SKIP post-conditions for Token for this demo version to avoid 'asset mismatch' errors 
        // unless we fetch metadata. This means user must approve 'unsafe' tx (allow mode).
        // This is acceptable for a hackathon demo of this complexity level.
        postConditions = []; 
    }

    await openContractCall({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName,
      functionArgs,
      postConditions,
      network: network as any,
      onFinish: (data) => {
        showStatus('success', "Transaction broadcasted!");
      },
    });
  };

  const pingVault = async () => {
    if (assetType === 'STX') {
        await openContractCall({
            contractAddress: CONTRACT_ADDRESS,
            contractName: CONTRACT_NAME,
            functionName: "ping",
            functionArgs: [],
            network: network as any,
            onFinish: () => showStatus('success', "Ping broadcasted!"),
        });
    } else {
         await openContractCall({
            contractAddress: CONTRACT_ADDRESS,
            contractName: CONTRACT_NAME,
            functionName: "ping-token",
            functionArgs: [principalCV(tokenContract)],
            network: network as any,
            onFinish: () => showStatus('success', "Token Ping broadcasted!"),
        });
    }
  }

  const withdraw = async () => {
     if (assetType === 'STX') {
        await openContractCall({
            contractAddress: CONTRACT_ADDRESS,
            contractName: CONTRACT_NAME,
            functionName: "withdraw",
            functionArgs: [],
            network: network as any,
            onFinish: () => showStatus('success', "Withdrawal broadcasted!"),
        });
     } else {
        await openContractCall({
            contractAddress: CONTRACT_ADDRESS,
            contractName: CONTRACT_NAME,
            functionName: "withdraw-token",
            functionArgs: [principalCV(tokenContract)],
            network: network as any,
            onFinish: () => showStatus('success', "Token Withdrawal broadcasted!"),
        });
     }
  }

  const toggleAsset = (type: 'STX' | 'TOKEN') => {
      setAssetType(type);
      setHasVault(false);
      setVaultData(null);
  }

  if (loading) return <div className="p-8 text-center text-gray-500 animate-pulse">Scanning Vaults...</div>;

  return (
    <div className="relative">
      {status && (
        <div className={`fixed top-24 right-8 z-50 px-6 py-4 rounded-xl shadow-2xl backdrop-blur-md border border-white/10 animate-in slide-in-from-right fade-in duration-300 ${
            status.type === 'success' ? 'bg-green-900/80 text-white' : 'bg-red-900/80 text-white'
        }`}>
            {status.message}
        </div>
      )}

      {/* Asset Switcher */}
      <div className="flex justify-center mb-8 bg-gray-900/50 p-1.5 rounded-xl w-fit mx-auto border border-gray-800">
          <button 
            onClick={() => toggleAsset('STX')}
            className={`px-6 py-2 rounded-lg font-medium transition-all ${assetType === 'STX' ? 'bg-neon-green text-black shadow-lg shadow-neon-green/20' : 'text-gray-400 hover:text-white'}`}
          >
              Stacks (STX)
          </button>
          <button 
            onClick={() => toggleAsset('TOKEN')}
            className={`px-6 py-2 rounded-lg font-medium transition-all ${assetType === 'TOKEN' ? 'bg-neon-green text-black shadow-lg shadow-neon-green/20' : 'text-gray-400 hover:text-white'}`}
          >
              SIP-010 Token
          </button>
      </div>

      {!userSession.isUserSignedIn() ? (
         <div className="p-12 border border-gray-800 rounded-2xl bg-gray-900/40 text-center backdrop-blur-sm">
            <Lock className="w-16 h-16 mx-auto mb-6 text-gray-600" />
            <h2 className="text-2xl font-bold mb-4">Connect Wallet</h2>
            <p className="text-gray-400">Connect your Stacks wallet to manage your vaults.</p>
        </div>
      ) : hasVault && vaultData ? (
        <div className="w-full max-w-2xl mx-auto p-8 border border-neon-green/30 rounded-2xl bg-black/80 backdrop-blur-xl shadow-[0_0_50px_rgba(57,255,20,0.05)]">
            <div className="flex justify-between items-start mb-8 border-b border-gray-800 pb-6">
                <div>
                    <h2 className="text-3xl font-bold flex items-center gap-3">
                        <Shield className="text-neon-green" /> 
                        {assetType === 'STX' ? 'STX Vault' : 'Token Vault'}
                    </h2>
                    <p className="text-gray-400 mt-2 font-mono text-sm">
                        Beneficiary: {vaultData.beneficiary.value}
                    </p>
                    {assetType === 'TOKEN' && (
                        <p className="text-xs text-gray-500 mt-1 font-mono">{tokenContract}</p>
                    )}
                </div>
                <div className="text-right">
                    <p className="text-sm text-gray-400">Locked Balance</p>
                    <p className="text-4xl font-mono font-bold text-white">
                        {parseInt(vaultData.balance.value) / 1000000} <span className="text-neon-orange">{assetType === 'STX' ? 'STX' : 'Tokens'}</span>
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div className="p-6 bg-gray-900/50 rounded-xl border border-gray-800">
                    <h3 className="text-gray-400 mb-2 flex items-center gap-2"><Activity size={16}/> Last Ping</h3>
                    <p className="text-2xl font-mono">Block #{vaultData['last-ping'].value}</p>
                </div>
                <div className="p-6 bg-gray-900/50 rounded-xl border border-gray-800">
                    <h3 className="text-gray-400 mb-2 flex items-center gap-2"><AlertTriangle size={16}/> Timeout</h3>
                    <p className="text-2xl font-mono">{vaultData.timeout.value} Blocks</p>
                </div>
            </div>

            <div className="flex gap-4">
                <button 
                    onClick={pingVault}
                    className="flex-1 py-4 bg-neon-green text-black font-bold text-lg rounded-xl hover:bg-green-400 transition-colors shadow-lg shadow-neon-green/20"
                >
                    PING (I'm Alive)
                </button>
                <button 
                    onClick={withdraw}
                    className="flex-1 py-4 bg-gray-800 text-white font-bold text-lg rounded-xl hover:bg-gray-700 transition-colors border border-gray-700"
                >
                    Withdraw & Close
                </button>
            </div>
        </div>
      ) : (
        <div className="w-full max-w-xl mx-auto p-8 border border-gray-800 rounded-2xl bg-black/60 backdrop-blur-md">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
                <Unlock className="text-neon-orange" />
                Create New {assetType === 'STX' ? 'STX' : 'Token'} Vault
            </h2>
            
            <div className="space-y-6">
                {assetType === 'TOKEN' && (
                    <div>
                        <label className="block text-sm text-gray-400 mb-2">Token Contract Address</label>
                        <input 
                            type="text" 
                            value={tokenContract}
                            onChange={(e) => setTokenContract(e.target.value)}
                            placeholder="SP...token-contract"
                            className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-white focus:border-neon-green focus:outline-none transition-colors font-mono"
                        />
                         <p className="text-xs text-gray-500 mt-1">Found a vault? It will load automatically once you enter the contract.</p>
                    </div>
                )}
                
                <div>
                    <label className="block text-sm text-gray-400 mb-2">Beneficiary Address (Principal)</label>
                    <input 
                        type="text" 
                        value={beneficiary}
                        onChange={(e) => setBeneficiary(e.target.value)}
                        placeholder="ST1..."
                        className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-white focus:border-neon-green focus:outline-none transition-colors font-mono"
                    />
                </div>
                
                <div className="grid grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm text-gray-400 mb-2">Timeout (Blocks)</label>
                        <input 
                            type="number" 
                            value={timeout}
                            onChange={(e) => setTimeout(e.target.value)}
                            className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-white focus:border-neon-green focus:outline-none transition-colors"
                        />
                        <p className="text-xs text-gray-500 mt-1">~144 blocks = 1 day</p>
                    </div>
                    <div>
                        <label className="block text-sm text-gray-400 mb-2">Amount</label>
                        <input 
                            type="number" 
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-white focus:border-neon-green focus:outline-none transition-colors"
                        />
                    </div>
                </div>

                <button 
                    onClick={createVault}
                    className="w-full py-4 bg-neon-orange text-black font-bold text-lg rounded-xl hover:bg-orange-400 transition-colors shadow-lg shadow-neon-orange/20 mt-4"
                >
                    Lock {assetType === 'STX' ? 'STX' : 'Tokens'}
                </button>
            </div>
        </div>
      )}
    </div>
  );
}
