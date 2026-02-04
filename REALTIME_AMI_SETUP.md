# Real-Time AMI Integration Setup Guide

This guide will help you set up real-time Asterisk AMI integration with your call center dashboard and test it with Zoiper.

## 🎯 Overview

Your dashboard will receive real-time events from Asterisk via AMI (Asterisk Manager Interface) and broadcast them to the frontend using Socket.IO. This creates a truly live dashboard that updates instantly when calls are made, answered, or completed.

## 📋 Prerequisites

1. **Asterisk PBX** installed and running
2. **Zoiper** or another SIP client for testing
3. **Node.js** server with Socket.IO (already configured)
4. **Supabase** database (already configured)

## 🔧 Step 1: Configure Asterisk AMI

### 1.1 Edit `/etc/asterisk/manager.conf`

```ini
[general]
enabled = yes
port = 5038
bindaddr = 0.0.0.0
webenabled = no

[dashboard]
secret = CallCenter2024!
deny = 0.0.0.0/0.0.0.0
permit = 127.0.0.1/255.255.255.0
permit = 192.168.1.0/255.255.255.0
read = system,call,agent,user,config,command,dtmf,reporting,cdr,dialplan,originate
write = system,call,agent,user,config,command,dtmf,reporting,cdr,dialplan,originate
writetimeout = 5000
displayconnects = yes
```

### 1.2 Configure SIP Extensions in `/etc/asterisk/sip.conf`

```ini
[general]
context = default
allowoverlap = no
udpbindaddr = 0.0.0.0:5060
tcpenable = no
tcpbindaddr = 0.0.0.0:5060
transport = udp
srvlookup = yes
disallow = all
allow = ulaw
allow = alaw
allow = gsm

; Agent Extensions
[101]
type = friend
secret = agent101
host = dynamic
context = agents
callerid = "Awa Diop" <101>
canreinvite = no
nat = force_rport,comedia

[102]
type = friend
secret = agent102
host = dynamic
context = agents
callerid = "Mamadou Ndiaye" <102>
canreinvite = no
nat = force_rport,comedia

[103]
type = friend
secret = agent103
host = dynamic
context = agents
callerid = "Fatou Fall" <103>
canreinvite = no
nat = force_rport,comedia

[104]
type = friend
secret = agent104
host = dynamic
context = agents
callerid = "Ousmane Ba" <104>
canreinvite = no
nat = force_rport,comedia
```

### 1.3 Configure Call Queues in `/etc/asterisk/queues.conf`

```ini
[general]
persistentmembers = yes
monitor-type = MixMonitor
updatecdr = yes

[Sales]
strategy = rrmemory
timeout = 30
retry = 5
maxlen = 0
announce-frequency = 30
announce-holdtime = yes
joinempty = yes
leavewhenempty = no
ringinuse = no
memberdelay = 0
weight = 0
musicclass = default

member => SIP/101
member => SIP/102

[Support]
strategy = rrmemory
timeout = 30
retry = 5
maxlen = 0
announce-frequency = 30
announce-holdtime = yes
joinempty = yes
leavewhenempty = no
ringinuse = no
memberdelay = 0
weight = 0
musicclass = default

member => SIP/103
member => SIP/104

[Accounting]
strategy = rrmemory
timeout = 30
retry = 5
maxlen = 0
announce-frequency = 30
announce-holdtime = yes
joinempty = yes
leavewhenempty = no
ringinuse = no
memberdelay = 0
weight = 0
musicclass = default

member => SIP/101
member => SIP/103
```

### 1.4 Configure Dialplan in `/etc/asterisk/extensions.conf`

```ini
[general]
static = yes
writeprotect = no
clearglobalvars = no

[globals]
CONSOLE = Console/dsp
IAXINFO = guest
TRUNK = Zap/G2
TRUNKMSD = 1

; Agent context
[agents]
exten => _1XX,1,Dial(SIP/${EXTEN},20)
exten => _1XX,n,Hangup()

; Queue access
exten => 200,1,Answer()
exten => 200,n,Queue(Sales,t)
exten => 200,n,Hangup()

exten => 201,1,Answer()
exten => 201,n,Queue(Support,t)
exten => 201,n,Hangup()

exten => 202,1,Answer()
exten => 202,n,Queue(Accounting,t)
exten => 202,n,Hangup()

; Test extension for external calls
[default]
exten => _+221XXXXXXXX,1,Answer()
exten => _+221XXXXXXXX,n,Queue(Sales,t)
exten => _+221XXXXXXXX,n,Hangup()

exten => _77XXXXXXX,1,Answer()
exten => _77XXXXXXX,n,Queue(Sales,t)
exten => _77XXXXXXX,n,Hangup()
```

## 🔧 Step 2: Update Environment Configuration

Update your `.env` file:

```env
# Asterisk AMI Configuration
AMI_HOST=localhost
AMI_PORT=5038
AMI_USERNAME=dashboard
AMI_PASSWORD=CallCenter2024!
AMI_ENABLED=true
```

## 🔧 Step 3: Restart Asterisk

```bash
sudo systemctl restart asterisk
# OR
sudo asterisk -rx "core restart now"
```

Verify AMI is working:

```bash
telnet localhost 5038
```

You should see: `Asterisk Call Manager/X.X.X`

## 📱 Step 4: Configure Zoiper

### 4.1 Add SIP Account in Zoiper

1. **Account Type**: SIP
2. **Domain**: Your server IP (e.g., `192.168.1.100`)
3. **Username**: `101` (or 102, 103, 104)
4. **Password**: `agent101` (or agent102, etc.)
5. **Outbound Proxy**: Your server IP
6. **Port**: `5060`

### 4.2 Test Registration

- Zoiper should show "Registered" status
- Check Asterisk: `asterisk -rx "sip show peers"`

## 🧪 Step 5: Testing Real-Time Events

### 5.1 Start Your Application

```bash
# Terminal 1: Start backend
npm run server

# Terminal 2: Start frontend  
npm run dev
```

### 5.2 Test Scenarios

#### Test 1: Queue Call
1. From Zoiper, dial `200` (Sales queue)
2. Watch dashboard - should show call in queue immediately
3. Answer from another Zoiper client (extension 101/102)
4. Dashboard should show call as active
5. Hang up - dashboard should update to completed

#### Test 2: Agent Status Changes
1. Log in as agent in dashboard
2. Change status to "Paused"
3. Make a call to queue - should not route to paused agent
4. Change back to "Available" - calls should route again

#### Test 3: Multiple Calls
1. Make multiple calls to different queues
2. Watch real-time updates on dashboard
3. Answer/hang up calls - observe live statistics

## 🔍 Step 6: Monitoring and Debugging

### 6.1 Asterisk Logs

```bash
# Watch Asterisk logs
tail -f /var/log/asterisk/full

# Enable AMI debugging
asterisk -rx "manager set debug on"
```

### 6.2 Application Logs

Your Node.js server will log AMI events:

```
📞 Call SIM-1234 joined queue Sales from +221 77 123 45 67
✅ Agent 101 connected to call SIM-1234 (waited 15s)
🏁 Auto-completing call SIM-1234 after 45s talk time
```

### 6.3 Browser Console

Open browser dev tools to see Socket.IO events:

```javascript
// In browser console
socket.on('dashboard-update', (data) => {
  console.log('Dashboard update:', data);
});
```

## 🚀 Step 7: Advanced Features

### 7.1 Call Recording (Optional)

Add to `/etc/asterisk/queues.conf`:

```ini
monitor-format = wav
monitor-type = MixMonitor
```

### 7.2 Queue Announcements

Create audio files in `/var/lib/asterisk/sounds/`:
- `queue-sales.wav`
- `queue-support.wav`
- `queue-accounting.wav`

Update queues.conf:

```ini
[Sales]
announce = queue-sales
```

### 7.3 Real-Time Statistics

Your dashboard already calculates:
- Average wait time
- Calls answered/abandoned
- Agent performance metrics
- Queue depth

## 🔧 Troubleshooting

### AMI Connection Issues

1. **Check Asterisk Status**:
   ```bash
   sudo systemctl status asterisk
   asterisk -rx "core show version"
   ```

2. **Verify AMI Settings**:
   ```bash
   asterisk -rx "manager show settings"
   asterisk -rx "manager show users"
   ```

3. **Test AMI Connection**:
   ```bash
   telnet localhost 5038
   ```

### SIP Registration Issues

1. **Check SIP Status**:
   ```bash
   asterisk -rx "sip show peers"
   asterisk -rx "sip show registry"
   ```

2. **Network Issues**:
   - Check firewall (ports 5060, 10000-20000)
   - Verify NAT settings
   - Check network connectivity

### Queue Issues

1. **Check Queue Status**:
   ```bash
   asterisk -rx "queue show"
   asterisk -rx "queue show Sales"
   ```

2. **Agent Status**:
   ```bash
   asterisk -rx "queue show Sales members"
   ```

## 📊 Expected Results

After setup, you should see:

1. **Real-time call updates** - Calls appear instantly when made
2. **Live agent status** - Agent availability updates immediately  
3. **Queue statistics** - Wait times, abandonment rates update live
4. **Call routing** - Calls automatically route to available agents
5. **Performance metrics** - Real-time dashboard with live data

## 🎉 Success Indicators

- ✅ AMI connection established
- ✅ Zoiper clients registered
- ✅ Calls route to queues
- ✅ Dashboard updates in real-time
- ✅ Agent status changes reflected
- ✅ Statistics calculate correctly

Your call center dashboard is now fully integrated with Asterisk for real-time monitoring!