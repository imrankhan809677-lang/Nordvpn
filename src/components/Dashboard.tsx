import React, { useState, useEffect } from "react";
import { auth, db } from "../lib/firebase";
import { signOut } from "firebase/auth";
import { collection, addDoc, serverTimestamp, query, where, orderBy, limit, getDocs, doc, onSnapshot } from "firebase/firestore";
import { motion, AnimatePresence } from "motion/react";
import { 
  Shield, 
  Power, 
  Globe, 
  Zap, 
  Settings, 
  LogOut, 
  ChevronRight, 
  Activity, 
  Clock, 
  ShieldCheck,
  TrendingUp,
  MapPin,
  Menu,
  X
} from "lucide-react";
import { toast } from "sonner";
import { VPNServer, UserProfile, ConnectionLog } from "../types";
import { handleFirestoreError, OperationType } from "../lib/firestore-errors";

export default function Dashboard() {
  const [servers, setServers] = useState<VPNServer[]>([]);
  const [selectedServer, setSelectedServer] = useState<VPNServer | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [connectionHistory, setConnectionHistory] = useState<ConnectionLog[]>([]);
  const [status, setStatus] = useState<"disconnected" | "connecting" | "connected">("disconnected");
  const [currentIP, setCurrentIP] = useState<string>("8.8.8.8");
  const [stats, setStats] = useState({ ping: 24, speed: 125 });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [alwaysOn, setAlwaysOn] = useState(true);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const [logs, setLogs] = useState<{msg: string, type: 'info' | 'warn' | 'err', time: string}[]>([]);
  const [downtime, setDowntime] = useState(0);
  const [lastDisconnectTime, setLastDisconnectTime] = useState<number | null>(null);

  const addLog = (msg: string, type: 'info' | 'warn' | 'err' = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [{ msg, type, time: timestamp }, ...prev].slice(0, 50));
  };

  // Always-On Auto-Reconnect Logic
  useEffect(() => {
    let reconnectTimer: NodeJS.Timeout;

    if (alwaysOn && status === "disconnected") {
      addLog("Always-On triggered: Auto-starting connection...", "warn");
      connect();
    }

    if (status === "connecting") {
      reconnectTimer = setTimeout(async () => {
        const success = Math.random() > 0.1; // 90% success rate simulation
        if (success) {
          setStatus("connected");
          setReconnectAttempts(0);
          setCurrentIP(selectedServer?.ip || "1.2.3.4");
          addLog("Tunnel established via WireGuard (Persistent Keepalive: 25s)", "info");
          
          if (lastDisconnectTime) {
            const diff = Date.now() - lastDisconnectTime;
            setDowntime(diff);
            addLog(`Recovery complete. Total downtime: ${diff}ms`, "info");
          }

          // Log to DB
          if (auth.currentUser && selectedServer) {
            const path = "connections";
            try {
              await addDoc(collection(db, path), {
                userId: auth.currentUser.uid,
                serverId: selectedServer.id,
                serverName: `${selectedServer.flag} ${selectedServer.country}`,
                startTime: serverTimestamp(),
                ipAddress: selectedServer.ip,
                bandwidthUsed: Math.floor(Math.random() * 500) + 100
              });
            } catch (error) {
              handleFirestoreError(auth, error, OperationType.WRITE, path);
            }
          }
        } else {
          setReconnectAttempts(prev => prev + 1);
          addLog(`Handshake failed. Retrying in 1000ms... (Attempt ${reconnectAttempts + 1})`, "err");
          setStatus("disconnected");
          setLastDisconnectTime(Date.now());
        }
      }, 1000);
    }

    return () => clearTimeout(reconnectTimer);
  }, [status, alwaysOn, selectedServer]);

  // Network Sensitivity Simulation (Simulate random drop every 60s)
  useEffect(() => {
    const interval = setInterval(() => {
      if (status === "connected" && alwaysOn) {
        const drop = Math.random() > 0.85;
        if (drop) {
          addLog("Network change detected (WiFi -> Mobile). Instant drop triggered.", "warn");
          setStatus("disconnected");
          setLastDisconnectTime(Date.now());
          setCurrentIP("8.8.8.8");
        }
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [status, alwaysOn]);

  // Keep-alive Heartbeat
  useEffect(() => {
    if (status !== "connected") return;
    const interval = setInterval(() => {
      addLog(`Keep-alive packet sent to ${selectedServer?.country} (Latency: 28ms)`, "info");
    }, 10000);
    return () => clearInterval(interval);
  }, [status, selectedServer]);

  const connect = () => {
    setStatus("connecting");
  };

  const disconnect = () => {
    setAlwaysOn(false);
    setStatus("disconnected");
    setLastDisconnectTime(Date.now());
    setCurrentIP("8.8.8.8");
    addLog("User manual disconnect - Always-On disabled", "warn");
  };

  const toggleConnection = () => {
    if (status === "connected") {
      disconnect();
    } else {
      setAlwaysOn(true);
      connect();
    }
  };

  // Fetch IP
  const updateIP = async () => {
    try {
      const res = await fetch("https://api64.ipify.org?format=json");
      const data = await res.json();
      setCurrentIP(data.ip);
    } catch (e) {
      setCurrentIP("8.8.8.8");
    }
  };

  // Fetch servers & Profile
  useEffect(() => {
    updateIP();
    fetch("/api/servers")
      .then(res => res.json())
      .then(data => {
        setServers(data);
        setSelectedServer(data[0]);
      });

    if (auth.currentUser) {
      const unsub = onSnapshot(doc(db, "users", auth.currentUser.uid), (doc) => {
        setUserProfile(doc.data() as UserProfile);
      }, (error) => {
        handleFirestoreError(auth, error, OperationType.GET, `users/${auth.currentUser?.uid}`);
      });
      return () => unsub();
    }
  }, []);

  // Fetch History
  useEffect(() => {
    if (auth.currentUser) {
      const q = query(
        collection(db, "connections"),
        where("userId", "==", auth.currentUser.uid),
        orderBy("startTime", "desc"),
        limit(5)
      );
      getDocs(q).then(snap => {
        setConnectionHistory(snap.docs.map(d => ({ id: d.id, ...d.data() } as ConnectionLog)));
      }).catch(error => {
        handleFirestoreError(auth, error, OperationType.LIST, "connections");
      });
    }
  }, [status]);

  const handleLogout = () => signOut(auth);

  return (
    <div className="flex h-screen bg-[#050505] overflow-hidden">
      {/* Sidebar - Desktop */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-72 bg-[#0A0A0A] border-r border-white/5 transform transition-transform duration-300 lg:relative lg:translate-x-0
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
      `}>
        <div className="p-6 h-full flex flex-col">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-600/20">
                <Shield className="text-white w-5 h-5" />
              </div>
              <span className="text-lg font-bold tracking-tight text-white">NexusVPN</span>
            </div>
            <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-gray-500">
              <X size={20} />
            </button>
          </div>

          <div className="mb-8">
            <div className="flex items-center gap-2 mb-4 px-2">
              <Globe size={14} className="text-gray-500" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Fastest Servers</span>
            </div>
            
            <div className="space-y-1">
              {servers.map((server) => (
                <button
                  key={server.id}
                  onClick={() => {
                    setSelectedServer(server);
                    if (status === "connected") toggleConnection(); // Reconnect if server changes
                  }}
                  className={`
                    w-full flex items-center justify-between p-3 rounded-xl transition-all group
                    ${selectedServer?.id === server.id ? "bg-blue-600/10 text-blue-400" : "hover:bg-white/5 text-gray-400"}
                  `}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-lg">{server.flag}</span>
                    <div className="text-left">
                      <p className={`text-sm font-medium ${selectedServer?.id === server.id ? "text-white" : ""}`}>{server.country}</p>
                      <p className="text-[10px] opacity-50">{server.city}</p>
                    </div>
                  </div>
                  <ChevronRight size={14} className={`transition-transform ${selectedServer?.id === server.id ? "translate-x-0" : "-translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-100"}`} />
                </button>
              ))}
            </div>
          </div>

          <div className="mt-auto pt-6 border-t border-white/5">
            <div className="flex items-center gap-3 px-2 mb-4">
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white border-2 border-white/10">
                {userProfile?.displayName?.[0].toUpperCase() || "U"}
              </div>
              <div className="flex-1 overflow-hidden">
                <p className="text-sm font-semibold truncate">{userProfile?.displayName}</p>
                <p className="text-[10px] text-gray-500 truncate uppercase tracking-wider">{userProfile?.subscriptionType} account</p>
              </div>
            </div>
            <button 
              onClick={handleLogout}
              className="w-full flex items-center gap-3 p-3 rounded-xl text-gray-500 hover:text-red-400 hover:bg-red-400/5 transition-all text-sm"
            >
              <LogOut size={18} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative overflow-hidden h-full">
        {/* Header */}
        <header className="flex items-center justify-between p-6 border-b border-white/5 lg:hidden">
          <button onClick={() => setSidebarOpen(true)} className="p-2 bg-white/5 rounded-lg">
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-2">
             <Shield className="text-blue-500 w-5 h-5" />
             <span className="font-bold">NexusVPN</span>
          </div>
          <div className="w-10"></div>
        </header>

        {/* Viewport */}
        <div className="flex-1 p-6 md:p-10 overflow-y-auto custom-scrollbar">
          <div className="max-w-5xl mx-auto space-y-8">
            
            {/* Connection Hero */}
            <div className="relative rounded-[2rem] bg-[#0E0E0E] overflow-hidden border border-white/5 p-8 md:p-12 shadow-2xl">
              {/* Background Map Simulation */}
              <div className="absolute inset-0 opacity-[0.05] pointer-events-none select-none">
                <svg viewBox="0 0 1000 500" className="w-full h-full fill-white">
                  {/* Simplistic World Outline */}
                  <path d="M100,200 Q200,150 300,180 T500,200 T700,150 T900,200" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
                  
                  {/* Connection Path */}
                  {status === "connected" && selectedServer && (
                    <motion.path 
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 2, ease: "easeInOut" }}
                      d={`M150,250 Q300,100 ${200 + (selectedServer.lng + 180) * 2},${250 - selectedServer.lat * 2}`} 
                      fill="none" 
                      stroke="#3b82f6" 
                      strokeWidth="2" 
                      strokeDasharray="4,4" 
                    />
                  )}

                  {/* Nodes */}
                  <circle cx="150" cy="250" r="4" fill="#3b82f6" className="animate-pulse" />
                  {selectedServer && (
                     <motion.circle 
                       key={selectedServer.id}
                       cx={200 + (selectedServer.lng + 180) * 2} 
                       cy={250 - selectedServer.lat * 2} 
                       r="6" 
                       fill={status === "connected" ? "#3b82f6" : "#444"} 
                       initial={{ scale: 0 }}
                       animate={{ scale: [1, 1.5, 1] }}
                       transition={{ duration: 2, repeat: Infinity }}
                     />
                  )}
                </svg>
              </div>


              <div className="relative z-10 flex flex-col items-center text-center">
                <div className={`
                  mb-8 inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] border transition-all duration-500
                  ${status === "connected" ? "bg-green-500/10 text-green-500 border-green-500/20" : status === "connecting" ? "bg-yellow-500/10 text-yellow-500 border-yellow-500/20" : "bg-red-500/10 text-red-500 border-red-500/20"}
                `}>
                  <div className={`w-1.5 h-1.5 rounded-full ${status === "connected" ? "bg-green-500 animate-ping" : status === "connecting" ? "bg-yellow-500 animate-pulse" : "bg-red-500"}`}></div>
                  {status === "connected" ? "24/7 Tunnel Active" : status === "connecting" ? "Always-On Reconnecting..." : "Manual Disconnect"}
                </div>

                <div className="mb-10 relative">
                  <motion.button 
                    onClick={toggleConnection}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className={`
                      w-32 h-32 rounded-full flex items-center justify-center transition-all duration-700 shadow-[0_0_50px_rgba(37,99,235,0)]
                      ${status === "connected" ? "bg-blue-600 shadow-[0_0_50px_rgba(37,99,235,0.4)]" : "bg-[#1A1A1A] hover:bg-[#222]"}
                    `}
                  >
                    <Power size={48} className={status === "connected" ? "text-white" : "text-gray-600"} strokeWidth={1.5} />
                  </motion.button>
                  
                  {/* Orbit Animation */}
                  {status === "connected" && (
                    <motion.div 
                      animate={{ rotate: 360 }}
                      transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                      className="absolute inset-[-20px] border border-blue-500/20 rounded-full pointer-events-none"
                    >
                      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2 h-2 bg-blue-500 rounded-full shadow-[0_0_10px_#3b82f6]"></div>
                    </motion.div>
                  )}
                </div>

                <div className="space-y-2">
                   <h3 className="text-xl font-bold">{status === "connected" ? "VPN is Active" : "VPN is Offline"}</h3>
                   <div className="flex items-center justify-center gap-4 text-sm text-gray-500 font-mono tracking-wider">
                      <div className="flex flex-col items-center">
                        <span className="text-[10px] text-gray-600 mb-1">CURRENT IP</span>
                        <span className={`transition-colors duration-500 ${status === "connected" ? "text-blue-400 font-bold" : ""}`}>{currentIP}</span>
                      </div>
                      <div className="h-4 w-[1px] bg-white/10"></div>
                      <div className="flex flex-col items-center">
                        <span className="text-[10px] text-gray-600 mb-1">PROTO</span>
                        <span>WIREGUARD</span>
                      </div>
                   </div>
                </div>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { label: "Connection Strength", value: "98%", sub: "Encryption Health", icon: ShieldCheck, color: "text-green-500" },
                { label: "Real-time Ping", value: `${stats.ping} ms`, sub: "Latency to Server", icon: Activity, color: "text-blue-400" },
                { label: "Download Speed", value: `${stats.speed} Mbps`, sub: "Traffic Optimization", icon: TrendingUp, color: "text-indigo-400" }
              ].map((stat, i) => (
                <div key={i} className="p-6 rounded-3xl bg-[#0E0E0E] border border-white/5 flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <div className={`p-2 rounded-xl bg-white/5 ${stat.color}`}>
                      <stat.icon size={20} />
                    </div>
                    <span className="text-[10px] font-bold text-gray-600 uppercase tracking-widest">Active</span>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-white mb-1">{stat.value}</p>
                    <p className="text-xs text-gray-500 mb-0.5">{stat.label}</p>
                    <p className="text-[10px] text-gray-700">{stat.sub}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom Section: History & Settings */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
               {/* Connection History */}
               <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-2 px-2">
                    <Clock size={16} className="text-blue-500" />
                    <h4 className="text-sm font-bold uppercase tracking-widest text-gray-400">Connection History</h4>
                  </div>
                  <div className="bg-[#0E0E0E] rounded-3xl border border-white/5 overflow-hidden">
                    {connectionHistory.length > 0 ? (
                      <div className="divide-y divide-white/5">
                        {connectionHistory.map((log, i) => (
                          <div key={i} className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors">
                            <div className="flex items-center gap-4">
                               <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-sm">
                                  {log.serverName?.split(" ")[0]}
                               </div>
                               <div>
                                 <p className="text-sm font-medium">{log.serverName?.split(" ").slice(1).join(" ")}</p>
                                 <p className="text-[10px] text-gray-500">{new Date(log.startTime?.seconds * 1000).toLocaleString()}</p>
                               </div>
                            </div>
                            <div className="text-right">
                               <p className="text-xs font-mono text-gray-400">{log.ipAddress}</p>
                               <p className="text-[10px] text-blue-500/60 uppercase">AES-256-GCM</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-12 text-center text-gray-600 flex flex-col items-center gap-2">
                        <Activity size={32} className="opacity-20" />
                        <p className="text-xs">No connection logs available yet</p>
                      </div>
                    )}
                  </div>
               </div>

               {/* Quick Settings */}
               <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-2 px-2">
                    <Settings size={16} className="text-blue-500" />
                    <h4 className="text-sm font-bold uppercase tracking-widest text-gray-400">Security Suite</h4>
                  </div>
                  <div className="bg-[#0E0E0E] rounded-3xl border border-white/5 p-6 space-y-6">
                    {[
                      { icon: Shield, label: "Kill Switch", desc: "Block internet if VPN drops", active: true },
                      { icon: Zap, label: "Auto-Connect", desc: "Protect on login", active: false },
                      { icon: MapPin, label: "Smart Routing", desc: "Fastest exit point", active: true }
                    ].map((config, i) => (
                      <div key={i} className="flex items-center justify-between">
                        <div className="flex gap-4">
                          <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-blue-400">
                             <config.icon size={20} />
                          </div>
                          <div>
                            <p className="text-sm font-medium">{config.label}</p>
                            <p className="text-[10px] text-gray-500">{config.desc}</p>
                          </div>
                        </div>
                        <button className={`w-10 h-5 rounded-full transition-colors relative ${config.active ? "bg-blue-600" : "bg-gray-800"}`}>
                           <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all ${config.active ? "right-1" : "left-1"}`}></div>
                        </button>
                      </div>
                    ))}
                  </div>
               </div>
            </div>
               
            {/* Stability Audit Logs */}
            <div className="space-y-4 pb-12">
               <div className="flex items-center justify-between mb-2 px-2">
                 <div className="flex items-center gap-2">
                    <Activity size={16} className="text-blue-500" />
                    <h4 className="text-sm font-bold uppercase tracking-widest text-gray-400">Stability Audit Console</h4>
                 </div>
                 <div className="flex items-center gap-4 text-[10px] font-mono text-gray-600">
                    <span>UPTIME: {status === 'connected' ? '24/7 ACTIVE' : '00:00:00'}</span>
                    <span>DOWNTIME: {downtime}ms</span>
                    <span>ATTEMPTS: {reconnectAttempts}</span>
                 </div>
               </div>
               <div className="bg-[#0A0A0A] border border-white/5 rounded-3xl p-6 font-mono text-[10px] overflow-hidden">
                 <div className="h-48 overflow-y-auto custom-scrollbar flex flex-col-reverse gap-2">
                   {logs.length > 0 ? logs.map((log, i) => (
                     <div key={i} className="flex gap-4 opacity-80 hover:opacity-100 transition-opacity">
                       <span className="text-gray-600 w-16 shrink-0">[{log.time}]</span>
                       <span className={`
                         ${log.type === 'err' ? 'text-red-400' : log.type === 'warn' ? 'text-yellow-400' : 'text-blue-400'}
                         flex-1
                       `}>
                         {log.type === 'err' ? '✖' : log.type === 'warn' ? '!' : '✓'} {log.msg}
                       </span>
                     </div>
                   )) : (
                     <p className="text-gray-700 italic">Nexus Tunnel initialized... Waiting for telemetry</p>
                   )}
                 </div>
               </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
