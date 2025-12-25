import { ArrowRight, Shield, Clock, Lock } from "lucide-react";
import AppConnect from "@/components/AppConnect";
import VaultDashboard from "@/components/VaultDashboard";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24 bg-gradient-to-br from-black via-gray-900 to-black">
      <div className="z-10 max-w-5xl w-full items-center justify-between font-mono text-sm lg:flex">
        <p className="fixed left-0 top-0 flex w-full justify-center border-b border-gray-800 bg-gradient-to-b from-zinc-800/30 pb-6 pt-8 backdrop-blur-2xl lg:static lg:w-auto lg:rounded-xl lg:border lg:bg-gray-700/30 lg:p-4">
          Sentinel Vault &nbsp;
          <code className="font-mono font-bold text-neon-green">v1.0</code>
        </p>
        <div className="fixed right-0 top-0 p-6 z-20">
            <AppConnect />
        </div>
        <div className="fixed bottom-0 left-0 flex h-48 w-full items-end justify-center bg-gradient-to-t from-black via-black lg:static lg:h-auto lg:w-auto lg:bg-none">
          <a
            className="pointer-events-none flex place-items-center gap-2 p-8 lg:pointer-events-auto lg:p-0 text-gray-400 hover:text-white transition-colors"
            href="https://stacks.co"
            target="_blank"
            rel="noopener noreferrer"
          >
            Built on Stacks
          </a>
        </div>
      </div>

      <div className="relative flex place-items-center before:absolute before:h-[300px] before:w-[480px] before:-translate-x-1/2 before:rounded-full before:bg-gradient-radial before:from-neon-green/20 before:to-transparent before:blur-2xl before:content-[''] after:absolute after:-z-20 after:h-[180px] after:w-[240px] after:translate-x-1/3 after:bg-gradient-conic after:from-neon-green/40 after:via-neon-orange/40 after:blur-2xl after:content-[''] z-[-1]">
        <h1 className="text-6xl font-bold bg-clip-text text-transparent bg-gradient-to-b from-white to-gray-500 text-center">
          Sentinel Vault
        </h1>
      </div>
      
      <p className="mt-4 text-xl text-gray-400 text-center max-w-2xl mb-12">
        Secure your digital legacy. A non-custodial Dead Man's Switch for your Stacks assets.
      </p>

      {/* Main Dashboard Area */}
      <div className="w-full z-10 mb-32">
        <VaultDashboard />
      </div>

      <div className="mb-32 grid text-center lg:max-w-5xl lg:w-full lg:mb-0 lg:grid-cols-3 lg:text-left mt-16 gap-8">
        <FeatureCard 
          icon={<Shield className="w-10 h-10 mb-4 text-neon-green" />}
          title="Secure Storage"
          desc="Your assets are locked in a smart contract, accessible only by you or your beneficiary."
        />
        <FeatureCard 
          icon={<Clock className="w-10 h-10 mb-4 text-neon-orange" />}
          title="Inactivity Timer"
          desc="Set a timer. If you don't ping the vault, it unlocks for your tailored beneficiary."
        />
        <FeatureCard 
          icon={<Lock className="w-10 h-10 mb-4 text-white" />}
          title="Trustless"
          desc="No intermediaries. Pure Clarity smart contract logic ensuring your will is executed."
        />
      </div>
    </main>
  );
}

function FeatureCard({ icon, title, desc }: { icon: any, title: string, desc: string }) {
  return (
    <div className="group rounded-lg border border-transparent px-5 py-4 transition-colors hover:border-gray-700 hover:bg-gray-800/30 border-gray-800 bg-gray-900/20">
      <div className="flex justify-center lg:justify-start">
        {icon}
      </div>
      <h2 className={`mb-3 text-2xl font-semibold`}>
        {title}
      </h2>
      <p className={`m-0 max-w-[30ch] text-sm opacity-50`}>
        {desc}
      </p>
    </div>
  );
}
