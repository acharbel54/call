# 🔧 Configure Your Existing Asterisk Server

This guide will help you configure your VMware Asterisk server for real-time dashboard integration.

## 📋 Prerequisites

- Asterisk server running in VMware
- SSH/console access to the Asterisk server
- Root or sudo privileges

## 🔍 Step 1: Find Your VMware Server IP

First, we need to know the IP address of your VMware Asterisk server:

```bash
# On your VMware Asterisk server, run:
ip addr show
# OR
ifconfig
```

**Update the .env file** with your server's IP:
```bash
# In your .env file, change:
AMI_HOST=192.168.1.100  # Replace with your actual IP
```

## 🔧 Step 2: Configure AMI on Your Asterisk Server

### 2.1 Edit manager.conf

SSH into your VMware Asterisk server and edit the AMI configuration:

```bash
sudo nano /etc/asterisk/manager.conf
```

Add or update the configuration:

```ini
[general]
enabled = yes
port = 5038
bindaddr = 0.0.0.0
webenabled = no

[dashboard]
secret = CallCenter2024!
deny = 0.0.0.0/0.0.0.0
permit = 0.0.0.0/0.0.0.0
read = system,call,agent,user,config,command,dtmf,reporting,cdr,dialplan,originate
write = system,call,agent,user,config,command,dtmf,reporting,cdr,dialplan,originate
writetimeout = 5000
displayconnects = yes
```

### 2.2 Configure Queues (if not already done)

Edit `/etc/asterisk/queues.conf`:

```bash
sudo nano /etc/asterisk/queues.conf
```

Add Senegalese call center queues:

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
member => SIP/101
member => SIP/102

[Support]
strategy = rrmemory
timeout = 30
retry = 5
maxlen = 0
announce-frequency = 30
announce-holdtime = yes
member => SIP/103
member => SIP/104

[Accounting]
strategy = rrmemory
timeout = 30
retry = 5
maxlen = 0
announce-frequency = 30
announce-holdtime = yes
member => SIP/101
member => SIP/103
```

### 2.3 Configure SIP Extensions

Edit `/etc/asterisk/sip.conf` to add Senegalese agents:

```bash
sudo nano /etc/asterisk/sip.conf
```

Add these extensions:

```ini
; Senegalese Call Center Agents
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

## 🔄 Step 3: Restart Asterisk

After making the configuration changes:

```bash
# Option 1: Restart Asterisk service
sudo systemctl restart asterisk

# Option 2: Reload configuration (if Asterisk is running)
sudo asterisk -rx "core reload"

# Option 3: Reload specific modules
sudo asterisk -rx "module reload app_queue.so"
sudo asterisk -rx "module reload chan_sip.so"
sudo asterisk -rx "manager reload"
```

## 🔥 Step 4: Configure Firewall

Make sure the AMI port is accessible from your Windows machine:

```bash
# Ubuntu/Debian
sudo ufw allow 5038

# CentOS/RHEL
sudo firewall-cmd --permanent --add-port=5038/tcp
sudo firewall-cmd --reload

# Or disable firewall temporarily for testing
sudo systemctl stop ufw  # Ubuntu
sudo systemctl stop firewalld  # CentOS
```

## ✅ Step 5: Test the Connection

From your Windows machine, test the AMI connection:

```bash
# Update .env with your VMware server IP
AMI_HOST=YOUR_VMWARE_IP

# Test the connection
node test-ami-connection.mjs
```

## 🎯 Step 6: Start Real-Time Dashboard

If the connection test passes:

```bash
# Stop the simulation (if running)
# Ctrl+C in the simulate-ami-events.mjs terminal

# Restart your server to pick up the new AMI settings
# Ctrl+C in server terminal, then:
node server/index.js
```

## 🔍 Troubleshooting

### Connection Issues

**"Cannot connect to port 5038"**
- Check if Asterisk is running: `sudo systemctl status asterisk`
- Verify AMI is enabled: `sudo asterisk -rx "manager show settings"`
- Check firewall: `sudo netstat -an | grep 5038`

**"Authentication failed"**
- Verify credentials in `/etc/asterisk/manager.conf`
- Check username/password match your .env file
- Reload manager: `sudo asterisk -rx "manager reload"`

**"Permission denied"**
- Check AMI user permissions in manager.conf
- Ensure read/write permissions include necessary modules

### Network Issues

**VMware Network Configuration**
- Ensure VMware network is set to "Bridged" or "NAT" mode
- Check if Windows can ping the VMware server IP
- Verify no network isolation between Windows and VMware

## 📊 Expected Results

Once connected, you should see:

1. **Server logs**: "✅ Connected to Asterisk AMI successfully"
2. **Dashboard**: Real-time updates when calls are made
3. **AMI events**: Live call events in server console (if AMI_DEBUG=true)

## 🎉 Next Steps

1. **Configure SIP clients** (Zoiper, X-Lite, etc.) to connect to your VMware server
2. **Make test calls** to the queue numbers (200, 201, 202)
3. **Watch the dashboard** update in real-time!

---

**Need the VMware server IP?** Run this on your Asterisk server:
```bash
hostname -I | awk '{print $1}'
```