"use client";

import { useEffect, useState } from "react";
import { userSession, authenticate, signout } from "@/lib/stacks-session";
import { LogOut, Wallet } from "lucide-react";

export default function AppConnect() {
  const [mounted, setMounted] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [address, setAddress] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    if (userSession.isUserSignedIn()) {
      setIsSignedIn(true);
      const userData = userSession.loadUserData();
      // Mainnet: userData.profile.stxAddress.mainnet
      // Testnet: userData.profile.stxAddress.testnet
      setAddress(userData.profile.stxAddress.testnet || userData.profile.stxAddress.mainnet); 
    }
  }, []);

  if (!mounted) return <button className="px-4 py-2 bg-gray-800 rounded-lg text-gray-500">Loading...</button>;

  if (isSignedIn && address) {
    return (
      <div className="flex items-center gap-4">
        <div className="px-4 py-2 bg-gray-900 border border-neon-green/30 rounded-lg text-neon-green font-mono text-sm">
          {address.slice(0, 6)}...{address.slice(-4)}
        </div>
        <button
          onClick={signout}
          className="p-2 hover:bg-red-500/20 text-gray-400 hover:text-red-500 rounded-lg transition-colors"
          title="Sign Out"
        >
          <LogOut size={20} />
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={authenticate}
      className="group flex items-center gap-2 px-6 py-2 bg-white text-black font-semibold rounded-full hover:bg-neon-green hover:text-black transition-all shadow-[0_0_15px_rgba(255,255,255,0.3)] hover:shadow-[0_0_20px_rgba(57,255,20,0.6)]"
    >
      <Wallet size={18} />
      Connect Wallet
    </button>
  );
}
