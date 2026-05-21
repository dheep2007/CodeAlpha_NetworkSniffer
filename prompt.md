Build a professional real-time Cybersecurity Network Monitoring Dashboard.

This is a full-stack project simulation. Build the complete frontend as a 
React-based interactive dashboard that mimics a live SOC (Security Operations 
Center) monitoring tool — similar to Wireshark or Splunk in visual style.

═══════════════════════════════════════════
DESIGN REQUIREMENTS
═══════════════════════════════════════════

Theme: Dark background (#0a0e1a), terminal/hacker aesthetic
Font: Monospace for data, clean sans-serif for labels
Style: Professional cybersecurity tool — NOT a generic dashboard

═══════════════════════════════════════════
COMPONENTS TO BUILD
═══════════════════════════════════════════

1. TOP HEADER BAR
   - Title: "NetWatch — Real-Time Security Dashboard"
   - Live green pulsing dot with "LIVE" badge
   - Real-time clock (updates every second)
   - System status indicator

2. STAT CARDS ROW (4 cards)
   - Packets/sec (green)
   - Total packets captured (white)
   - Active unique IPs (amber)
   - Intrusion alerts count (red)

3. LIVE PACKET TABLE (left, large)
   - Columns: Time | Source IP | Destination IP | Protocol | Port | Length
   - Auto-scrolling, newest packet on top
   - Color-coded protocol badges: TCP=blue, UDP=yellow, ICMP=purple, DNS=green, HTTP=orange
   - Highlight new rows with a brief green flash animation
   - Max 50 rows visible, auto-remove old rows

4. PROTOCOL DISTRIBUTION CHART (right, donut)
   - Real-time donut chart using Recharts
   - TCP, UDP, ICMP, DNS, HTTP
   - Custom legend with live percentages
   - Updates every second

5. TRAFFIC VOLUME LINE GRAPH (full width)
   - X-axis: last 30 seconds of time labels
   - Y-axis: packets per second
   - Smooth line with area fill
   - Color: blue (#1e6aaa) with subtle fill

6. INTRUSION ALERT PANEL (right side)
   - Color-coded by severity:
     HIGH = red background, red left border
     MEDIUM = amber background, amber left border  
     LOW = green background, green left border
   - Each alert shows: message, source IP, port, timestamp
   - Auto-scrollable list, newest on top

7. TOP SOURCE IPs TABLE
   - IP address, packet count, visual bar
   - Top 6 IPs by traffic volume

8. THREAT LOG
   - Monospace text log
   - Color-coded lines by severity
   - Format: [HH:MM:SS] SEVERITY — message

═══════════════════════════════════════════
SIMULATION BEHAVIOR
═══════════════════════════════════════════

- Generate 3–12 random packets every second automatically
- Use realistic IP ranges: 192.168.x.x, 10.0.x.x, 172.16.x.x
- Destination IPs: 8.8.8.8, 1.1.1.1, known public IPs
- Random port numbers matching each protocol
- Random packet lengths: 40–1500 bytes
- Trigger a random intrusion alert every ~7 seconds
- All charts and tables update automatically — no page refresh

Alert types to simulate:
  - "Possible port scan detected" (HIGH)
  - "SYN flood attempt" (HIGH)
  - "ARP spoofing detected" (HIGH)
  - "Multiple failed SSH attempts" (HIGH)
  - "DNS tunneling pattern detected" (MEDIUM)
  - "Unusual ICMP traffic spike" (MEDIUM)
  - "UDP amplification pattern" (MEDIUM)
  - "Excessive DNS requests" (LOW)

═══════════════════════════════════════════
TECH STACK
═══════════════════════════════════════════

- React (functional components + hooks)
- Recharts for all charts
- useState, useEffect, useRef for state and intervals
- Tailwind utility classes for layout only
- All logic in one single JSX file

═══════════════════════════════════════════
IMPORTANT NOTES
═══════════════════════════════════════════

- This dashboard will later connect to a real Python Flask + Socket.IO backend
- The simulated data structure must match this exact shape so backend swap is easy:
  { time, src, dst, proto, port, len }   ← packet object
  { msg, sev, src, port, time }          ← alert object

- Design must look like a tool a cybersecurity professional would actually use
- No toy UI — make it impressive enough to show in a portfolio or LinkedIn post

Goal: When someone sees this dashboard, their first reaction should be
"this person knows what they are building"