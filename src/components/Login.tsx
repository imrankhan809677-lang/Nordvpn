import React, { useState } from "react";
import { signInWithPopup, GoogleAuthProvider } from "firebase/auth";
import { auth } from "../lib/firebase";
import { motion } from "motion/react";
import { Shield, Globe, Zap, Cpu } from "lucide-react";
import { toast } from "sonner";

export default function Login() {
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      toast.success("Welcome back to NexusVPN");
    } catch (error: any) {
      console.error(error);
      toast.error("Failed to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#050505] relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-blue-600/10 blur-[120px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-[-10%] left-[-10%] w-[400px] h-[400px] bg-indigo-600/10 blur-[100px] rounded-full pointer-events-none"></div>

      {/* Left Panel: Hero */}
      <div className="flex-1 p-8 md:p-16 flex flex-col justify-center relative z-10">
        <motion.div
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ duration: 0.6 }}
           className="max-w-md"
        >
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-600/20">
              <Shield className="text-white w-6 h-6" />
            </div>
            <span className="text-2xl font-bold tracking-tight text-white">NexusVPN</span>
          </div>

          <h1 className="text-4xl md:text-5xl font-bold text-white mb-6 leading-tight">
            Next-Gen Privacy <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-500">Without Compromise</span>
          </h1>
          
          <p className="text-gray-400 text-lg mb-10 leading-relaxed">
            Experience ultra-fast, military-grade encryption with 100+ servers worldwide. Your digital identity, secured by default.
          </p>

          <div className="grid grid-cols-2 gap-6 mb-12">
            {[
              { icon: Globe, label: "50+ Countries", sub: "Global Network" },
              { icon: Zap, label: "Ultra Fast", sub: "10Gbps Uplink" },
              { icon: Cpu, label: "AES-256", sub: "Bank-grade Security" },
              { icon: Shield, label: "No Logs", sub: "Strict Privacy" }
            ].map((item, i) => (
              <div key={i} className="flex flex-col gap-1">
                <div className="flex items-center gap-2 text-blue-400 mb-1">
                  <item.icon size={18} />
                  <span className="text-sm font-semibold text-gray-200">{item.label}</span>
                </div>
                <span className="text-xs text-gray-500">{item.sub}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Right Panel: Login Card */}
      <div className="flex-1 bg-[#0A0A0A] md:bg-transparent flex items-center justify-center p-6 relative z-10">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="w-full max-w-[400px] bg-[#0E0E0E] border border-white/5 rounded-3xl p-8 shadow-2xl backdrop-blur-sm"
        >
          <div className="text-center mb-8">
            <h2 className="text-2xl font-semibold text-white mb-2">Access Portal</h2>
            <p className="text-gray-500 text-sm">Securely log in to manage your connections</p>
          </div>

          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full py-3.5 px-4 bg-white text-black hover:bg-gray-200 rounded-xl font-semibold transition-all flex items-center justify-center gap-3 active:scale-[0.98] disabled:opacity-50"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-black/20 border-t-black rounded-full animate-spin"></div>
            ) : (
              <>
                <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
                <span>Continue with Google</span>
              </>
            )}
          </button>

          <div className="mt-8 pt-8 border-t border-white/5 flex flex-col gap-4 text-center">
            <p className="text-xs text-gray-600 uppercase font-bold tracking-widest">Enterprise Ready</p>
            <div className="flex justify-center gap-6 grayscale opacity-40 hover:grayscale-0 hover:opacity-100 transition-all cursor-not-allowed">
              <span className="text-sm">WireGuard®</span>
              <span className="text-sm">OpenVPN</span>
              <span className="text-sm">Shadowsocks</span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
