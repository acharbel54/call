# Asterisk AMI Configuration Guide

This document provides instructions for configuring Asterisk Manager Interface (AMI) to work with the call center dashboard.

## 1. Edit manager.conf

Add the following configuration to `/etc/asterisk/manager.conf`:

```ini
[general]
enabled = yes
port = 5038
bindaddr = 0.0.0.0

[dashboard]
secret = your_secure_password_here
deny = 0.0.0.0/0.0.0.0
permit = 127.0.0.1/255.255.255.0
permit = your_server_ip/255.255.255.0
read = system,call,agent,user,all
write = system,call,agent,user,all
writetimeout = 5000
```

### Configuration Parameters:

- **enabled**: Must be set to `yes` to enable AMI
- **port**: The port AMI listens on (default: 5038)
- **bindaddr**: IP address to bind to (0.0.0.0 for all interfaces)
- **secret**: Password for the AMI user (change this!)
- **permit**: IP addresses allowed to connect
- **read/write**: Permissions for the AMI user

## 2. Edit queues.conf

Configure your call queues in `/etc/asterisk/queues.conf`:

```ini
[general]
persistentmembers = yes
monitor-type = MixMonitor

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

member => SIP/101
member => SIP/103
```

### Queue Parameters:

- **strategy**: Call distribution strategy (rrmemory = round-robin with memory)
- **timeout**: Time to ring an agent before moving to next (seconds)
- **retry**: Time to wait before retrying (seconds)
- **maxlen**: Maximum queue length (0 = unlimited)
- **announce-frequency**: How often to announce position (seconds)
- **ringinuse**: Whether to ring agents already on a call

## 3. Reload Asterisk Configuration

After making changes, reload the Asterisk configuration:

```bash
asterisk -rx "manager reload"
asterisk -rx "queue reload"
```

Or reload all:

```bash
asterisk -rx "core reload"
```

## 4. Verify AMI Connection

Test the AMI connection using telnet:

```bash
telnet localhost 5038
```

You should see:

```
Asterisk Call Manager/X.X.X
```

Login with:

```
Action: Login
Username: dashboard
Secret: your_secure_password_here
```

## 5. Security Considerations

1. **Use Strong Passwords**: Never use default passwords in production
2. **Restrict IP Access**: Only allow connections from trusted IPs
3. **Use Firewall Rules**: Block port 5038 from external access
4. **SSL/TLS**: Consider using AMI over HTTPS for production
5. **Regular Updates**: Keep Asterisk updated with security patches

## 6. Firewall Configuration (Optional)

If using a firewall, allow AMI port:

```bash
# UFW
sudo ufw allow from your_server_ip to any port 5038

# iptables
sudo iptables -A INPUT -p tcp -s your_server_ip --dport 5038 -j ACCEPT
```

## 7. Monitored AMI Events

The dashboard listens to the following AMI events:

- **QueueCallerJoin**: When a caller joins a queue
- **AgentConnect**: When an agent answers a call
- **AgentComplete**: When an agent completes a call
- **QueueCallerAbandon**: When a caller abandons the queue
- **QueueMemberStatus**: Agent status changes
- **Hangup**: When a call ends
- **Newchannel**: When a new channel is created

## Troubleshooting

### Cannot Connect to AMI

1. Verify Asterisk is running: `asterisk -rx "core show version"`
2. Check AMI is enabled: `asterisk -rx "manager show settings"`
3. Verify port is listening: `netstat -tlnp | grep 5038`
4. Check firewall rules
5. Review Asterisk logs: `/var/log/asterisk/full`

### Events Not Received

1. Verify user has correct permissions in manager.conf
2. Check event subscriptions are enabled
3. Review AMI debug: `asterisk -rx "manager set debug on"`
4. Verify queues are configured correctly

### Connection Drops

1. Increase writetimeout in manager.conf
2. Check network stability
3. Review system resources (CPU, memory)
4. Check Asterisk logs for errors
