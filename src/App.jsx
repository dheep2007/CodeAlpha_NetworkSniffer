import React, { useState, useEffect, useRef } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { Shield, Radio, Activity, AlertTriangle, Clock, Server, Monitor } from 'lucide-react';

// --- CONFIG & CONSTANTS ---
const PROTOCOLS = ['TCP', 'UDP', 'ICMP', 'DNS', 'HTTP'];
const PROTOCOL_COLORS = {
  TCP: '#3b82f6', // blue
  UDP: '#eab308', // yellow
  ICMP: '#a855f7', // purple
  DNS: '#22c55e', // green
  HTTP: '#f97316' // orange
};

const SEVERITY_COLORS = {
  HIGH: 'border-red-500 bg-red-500/10 text-red-400',
  MEDIUM: 'border-yellow-500 bg-yellow-500/10 text-yellow-400',
  LOW: 'border-green-500 bg-green-500/10 text-green-400',
};

const ALERT_TYPES = [
  { msg: "Possible port scan detected", sev: "HIGH" },
  { msg: "SYN flood attempt", sev: "HIGH" },
  { msg: "ARP spoofing detected", sev: "HIGH" },
  { msg: "Multiple failed SSH attempts", sev: "HIGH" },
  { msg: "DNS tunneling pattern detected", sev: "MEDIUM" },
  { msg: "Unusual ICMP traffic spike", sev: "MEDIUM" },
  { msg: "UDP amplification pattern", sev: "MEDIUM" },
  { msg: "Excessive DNS requests", sev: "LOW" },
];

const KNOWN_DST = ['8.8.8.8', '1.1.1.1', '192.168.1.1', '10.0.0.1', '172.16.0.100', '198.51.100.1'];

// --- HELPER FUNCTIONS ---
const getRandomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const getRandomIP = () => {
  const prefixes = ['192.168.', '10.0.', '172.16.'];
  return prefixes[getRandomInt(0, 2)] + getRandomInt(0, 255) + '.' + getRandomInt(1, 254);
};
const getTimestamp = () => new Date().toLocaleTimeString('en-US', { hour12: false });

export default function App() {
  // --- STATE ---
  const [time, setTime] = useState(getTimestamp());
  const [packets, setPackets] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [threatLog, setThreatLog] = useState([]);
  const [metrics, setMetrics] = useState({
    totalPackets: 0,
    packetsPerSec: 0,
    activeIPs: 0,
    totalAlerts: 0
  });
  const [trafficData, setTrafficData] = useState(
    Array.from({ length: 30 }, (_, i) => ({ time: i, pps: 0 }))
  );

  const packetsRef = useRef(packets);
  const totalPacketsRef = useRef(0);
  const ipsRef = useRef(new Set());

  // Update refs to access latest state in intervals
  useEffect(() => {
    packetsRef.current = packets;
  }, [packets]);

  // --- CLOCK INTERVAL ---
  useEffect(() => {
    const timer = setInterval(() => {
      setTime(getTimestamp());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // --- SIMULATION INTERVAL ---
  useEffect(() => {
    let lastAlertTime = Date.now();

    const simLoop = setInterval(() => {
      const now = Date.now();
      const numPackets = getRandomInt(3, 12);
      
      // Generate packets
      const newPackets = [];
      for (let i = 0; i < numPackets; i++) {
        const p = {
          id: Math.random().toString(36).substring(7),
          time: getTimestamp(),
          src: getRandomIP(),
          dst: KNOWN_DST[getRandomInt(0, KNOWN_DST.length - 1)],
          proto: PROTOCOLS[getRandomInt(0, PROTOCOLS.length - 1)],
          port: getRandomInt(20, 65535),
          len: getRandomInt(40, 1500),
          isNew: true
        };
        newPackets.push(p);
        ipsRef.current.add(p.src);
        ipsRef.current.add(p.dst);
      }
      totalPacketsRef.current += numPackets;

      // Unflash old packets
      const updatedExisting = packetsRef.current.map(p => ({ ...p, isNew: false }));
      
      const allPackets = [...newPackets, ...updatedExisting].slice(0, 50);
      setPackets(allPackets);

      // Generate alert (~7s)
      if (now - lastAlertTime > 7000 && Math.random() > 0.3) {
        const alertType = ALERT_TYPES[getRandomInt(0, ALERT_TYPES.length - 1)];
        const newAlert = {
          id: Math.random().toString(36).substring(7),
          time: getTimestamp(),
          msg: alertType.msg,
          sev: alertType.sev,
          src: getRandomIP(),
          port: getRandomInt(20, 65535)
        };
        setAlerts(prev => [newAlert, ...prev].slice(0, 20));
        
        const logMsg = `[${newAlert.time}] ${newAlert.sev} \u2014 ${newAlert.msg} (Src: ${newAlert.src})`;
        setThreatLog(prev => [logMsg, ...prev].slice(0, 50));
        
        lastAlertTime = now;
      }

      // Update Metrics
      setMetrics(prev => ({
        totalPackets: totalPacketsRef.current,
        packetsPerSec: numPackets,
        activeIPs: ipsRef.current.size,
        totalAlerts: prev.totalAlerts + (now - lastAlertTime === 0 ? 1 : 0) // rough estimation if alert was just fired this tick or we just count alerts.length, actually let's calculate exact below.
      }));

      // Update Chart Data
      setTrafficData(prev => {
        const newData = [...prev.slice(1), { time: getTimestamp().split(':').slice(1).join(':'), pps: numPackets }];
        return newData;
      });

    }, 1000);

    return () => clearInterval(simLoop);
  }, []);

  // Update total alerts correctly
  useEffect(() => {
    setMetrics(m => ({ ...m, totalAlerts: alerts.length }));
  }, [alerts]);


  // --- COMPUTED DATA ---
  const protocolCounts = PROTOCOLS.map(proto => ({
    name: proto,
    value: packets.filter(p => p.proto === proto).length
  }));

  const topIPs = React.useMemo(() => {
    const counts = {};
    packets.forEach(p => {
      counts[p.src] = (counts[p.src] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([ip, count]) => ({ ip, count }));
  }, [packets]);


  return (
    <div className="min-h-screen bg-[#0a0e1a] text-gray-300 p-4 font-sans selection:bg-blue-500/30">
      
      {/* 1. TOP HEADER BAR */}
      <header className="flex flex-col md:flex-row justify-between items-center mb-6 pb-4 border-b border-gray-800">
        <div className="flex items-center gap-3">
          <Shield className="w-8 h-8 text-blue-500" />
          <div>
            <h1 className="text-2xl font-bold text-white tracking-widest uppercase">NetWatch</h1>
            <p className="text-xs text-gray-500 tracking-wider">Real-Time Security Dashboard</p>
          </div>
        </div>
        
        <div className="flex items-center gap-6 mt-4 md:mt-0">
          <div className="flex items-center gap-2 px-3 py-1 bg-gray-900 border border-gray-800 rounded-md">
            <Server className="w-4 h-4 text-gray-400" />
            <span className="text-sm">System: <span className="text-green-400">ONLINE</span></span>
          </div>
          
          <div className="flex items-center gap-2 px-3 py-1 bg-gray-900 border border-gray-800 rounded-md">
            <Clock className="w-4 h-4 text-gray-400" />
            <span className="text-sm font-mono">{time}</span>
          </div>

          <div className="flex items-center gap-2 px-3 py-1 bg-green-500/10 border border-green-500/30 rounded-md">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
            </span>
            <span className="text-sm text-green-400 font-bold tracking-widest">LIVE</span>
          </div>
        </div>
      </header>

      {/* 2. STAT CARDS ROW */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-[#111827] border border-gray-800 p-4 rounded-lg flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-sm mb-1 uppercase tracking-wider">Packets / Sec</p>
            <p className="text-3xl font-bold text-green-400">{metrics.packetsPerSec}</p>
          </div>
          <Activity className="w-8 h-8 text-gray-700" />
        </div>
        <div className="bg-[#111827] border border-gray-800 p-4 rounded-lg flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-sm mb-1 uppercase tracking-wider">Total Captured</p>
            <p className="text-3xl font-bold text-white">{metrics.totalPackets.toLocaleString()}</p>
          </div>
          <Radio className="w-8 h-8 text-gray-700" />
        </div>
        <div className="bg-[#111827] border border-gray-800 p-4 rounded-lg flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-sm mb-1 uppercase tracking-wider">Unique Active IPs</p>
            <p className="text-3xl font-bold text-yellow-500">{metrics.activeIPs}</p>
          </div>
          <Monitor className="w-8 h-8 text-gray-700" />
        </div>
        <div className="bg-[#111827] border border-gray-800 p-4 rounded-lg flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-sm mb-1 uppercase tracking-wider">Intrusion Alerts</p>
            <p className="text-3xl font-bold text-red-500">{metrics.totalAlerts}</p>
          </div>
          <AlertTriangle className="w-8 h-8 text-gray-700" />
        </div>
      </div>

      {/* MAIN GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        
        {/* 3. LIVE PACKET TABLE */}
        <div className="lg:col-span-2 bg-[#111827] border border-gray-800 rounded-lg flex flex-col h-[400px]">
          <div className="p-3 border-b border-gray-800 bg-black/20 flex justify-between items-center rounded-t-lg">
            <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider flex items-center gap-2">
              <Activity className="w-4 h-4" /> Live Packet Stream
            </h2>
            <span className="text-xs text-gray-500">Showing last 50</span>
          </div>
          <div className="flex-1 overflow-auto p-0">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#1a2235] sticky top-0 z-10 shadow-md">
                <tr>
                  <th className="p-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">Time</th>
                  <th className="p-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">Source IP</th>
                  <th className="p-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">Destination IP</th>
                  <th className="p-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">Proto</th>
                  <th className="p-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">Port</th>
                  <th className="p-2 text-xs font-semibold text-gray-400 uppercase tracking-wider text-right">Length</th>
                </tr>
              </thead>
              <tbody className="font-data align-middle">
                {packets.map((p) => (
                  <tr key={p.id} className={`border-b border-gray-800/50 transition-colors ${p.isNew ? 'flash-green' : 'hover:bg-gray-800/30'}`}>
                    <td className="p-2 text-gray-500">{p.time}</td>
                    <td className="p-2 text-gray-300">{p.src}</td>
                    <td className="p-2 text-gray-300">{p.dst}</td>
                    <td className="p-2">
                      <span className="px-2 py-0.5 rounded text-xs font-bold bg-gray-800/80" style={{ color: PROTOCOL_COLORS[p.proto] }}>
                        {p.proto}
                      </span>
                    </td>
                    <td className="p-2 text-gray-400">{p.port}</td>
                    <td className="p-2 text-gray-400 text-right">{p.len}</td>
                  </tr>
                ))}
                {packets.length === 0 && (
                  <tr><td colSpan="6" className="p-8 text-center text-gray-600 italic">Waiting for initial traffic...</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex flex-col gap-6">
          
          {/* 4. PROTOCOL DISTRIBUTION CHART */}
          <div className="bg-[#111827] border border-gray-800 rounded-lg flex flex-col h-[188px]">
            <div className="p-3 border-b border-gray-800 bg-black/20">
              <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">Protocol Distribution</h2>
            </div>
            <div className="flex-1 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={protocolCounts}
                    innerRadius={45}
                    outerRadius={65}
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                  >
                    {protocolCounts.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PROTOCOL_COLORS[entry.name]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#111827', borderColor: '#1f2937', color: '#d1d5db', fontSize: '12px' }}
                    itemStyle={{ color: '#d1d5db' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              {/* Custom Legend */}
              <div className="absolute top-1/2 right-4 -translate-y-1/2 flex flex-col gap-2">
                {protocolCounts.map(p => (
                  <div key={p.name} className="flex items-center gap-2 text-xs">
                    <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: PROTOCOL_COLORS[p.name] }}></span>
                    <span className="text-gray-400 w-8">{p.name}</span>
                    <span className="text-gray-200 font-bold">{p.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 6. INTRUSION ALERT PANEL */}
          <div className="bg-[#111827] border border-gray-800 rounded-lg flex flex-col h-[188px]">
            <div className="p-3 border-b border-gray-800 bg-black/20 flex justify-between items-center bg-red-500/5">
              <h2 className="text-sm font-semibold text-red-500 uppercase tracking-wider flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" /> Active Threats
              </h2>
              <span className="bg-red-500/20 text-red-400 py-0.5 px-2 rounded-full text-xs">{alerts.length}</span>
            </div>
            <div className="flex-1 overflow-auto p-2 space-y-2">
              {alerts.length === 0 ? (
                <div className="h-full flex items-center justify-center text-gray-600 text-sm italic">No threats detected.</div>
              ) : (
                alerts.map(alert => (
                  <div key={alert.id} className={`p-2 border-l-4 rounded bg-gray-900 ${SEVERITY_COLORS[alert.sev]}`}>
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-bold text-xs uppercase tracking-wide">{alert.sev} ALERT</span>
                      <span className="text-[10px] text-gray-500 font-mono">{alert.time}</span>
                    </div>
                    <p className="text-sm font-medium text-white mb-1">{alert.msg}</p>
                    <div className="flex gap-3 text-xs opacity-80 font-mono">
                      <span>Src: {alert.src}</span>
                      <span>Port: {alert.port}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      </div>

      {/* 5. TRAFFIC VOLUME LINE GRAPH */}
      <div className="bg-[#111827] border border-gray-800 rounded-lg mb-6 flex flex-col h-[250px]">
        <div className="p-3 border-b border-gray-800 bg-black/20">
          <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">Traffic Volume (pps) last 30s</h2>
        </div>
        <div className="flex-1 p-4 pb-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trafficData} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorPps" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1e40af" stopOpacity={0.5}/>
                  <stop offset="95%" stopColor="#1e40af" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="time" stroke="#4b5563" fontSize={10} tickMargin={10} minTickGap={20} />
              <YAxis stroke="#4b5563" fontSize={10} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#111827', borderColor: '#1f2937', color: '#d1d5db' }}
                itemStyle={{ color: '#60a5fa' }}
              />
              <Area type="monotone" dataKey="pps" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorPps)" isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* BOTTOM GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* 7. TOP SOURCE IPs */}
        <div className="bg-[#111827] border border-gray-800 rounded-lg flex flex-col h-[250px]">
          <div className="p-3 border-b border-gray-800 bg-black/20">
            <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">Top Source IPs</h2>
          </div>
          <div className="flex-1 p-4 space-y-3">
            {topIPs.length === 0 ? (
               <div className="h-full flex items-center justify-center text-gray-600 text-sm italic">Waiting for data...</div>
            ) : (
              topIPs.map((item, idx) => {
                const max = topIPs[0].count;
                const percentage = Math.max(5, (item.count / max) * 100);
                return (
                  <div key={item.ip} className="flex flex-col gap-1">
                    <div className="flex justify-between text-xs font-mono text-gray-300">
                      <span>{idx + 1}. {item.ip}</span>
                      <span className="text-gray-500">{item.count} pkts</span>
                    </div>
                    <div className="h-1.5 w-full bg-gray-800 rounded overflow-hidden">
                      <div className="h-full bg-blue-500 rounded" style={{ width: `${percentage}%` }}></div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* 8. THREAT LOG */}
        <div className="lg:col-span-2 bg-[#111827] border border-gray-800 rounded-lg flex flex-col h-[250px]">
          <div className="p-3 border-b border-gray-800 bg-black/20">
            <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">Raw Threat Log</h2>
          </div>
          <div className="flex-1 overflow-auto p-4 bg-[#0a0e1a] rounded-b-lg font-data text-xs space-y-1">
            {threatLog.length === 0 ? (
              <div className="text-gray-600 italic">No threats logged yet. Operating normally.</div>
            ) : (
              threatLog.map((log, i) => {
                let colorClass = 'text-gray-400';
                if (log.includes('HIGH')) colorClass = 'text-red-400';
                if (log.includes('MEDIUM')) colorClass = 'text-yellow-400';
                if (log.includes('LOW')) colorClass = 'text-green-400';
                
                return (
                  <div key={i} className={`whitespace-nowrap ${colorClass}`}>
                    <span className="opacity-50 select-none mr-2">{'>'}</span>{log}
                  </div>
                )
              })
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
