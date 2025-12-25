import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sentinel Vault",
  description: "Secure Dead Man's Switch for your Stacks Assets",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen bg-black text-white selection:bg-neon-green selection:text-black">
        {children}
      </body>
    </html>
  );
}
