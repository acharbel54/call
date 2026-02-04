# 🚀 Real-Time AMI Integration Guide

This guide explains how to set up real-time Asterisk AMI integration with your Senegalese call center dashboard.

## 🎯 Current Status

✅ **AMI Integration Code**: Fully implemented in `server/index.js`  
✅ **Socket.IO Real-time**: Dashboard receives live updates  
✅ **Event Handlers**: All major AMI events are handled  
✅ **Simulation Mode**: Works without Asterisk for testing  
⏳ **Asterisk Setup**: Requires configuration (see options below)  

## 🔧 Setup Options

### Option 1: Docker Asterisk (Recommended for Testing)

1. **Install Docker Desktop** (if not installed)
2. **Start Asterisk container**:
   ```bash
   docker-compose up -d asterisk
   ```
3. **Enable AMI in your app**:
   ```bash
   # In .env file
   AMI_ENABLED=true
   ```
4. **Restart your server**:
   ```bash
   npm run server
   ```

### Option 2: Native Asterisk Installation

#### Windows (WSL2)
```bash
# Install WSL2 Ubuntu
wsl --install -d Ubuntu

# In WSL2:
sudo apt update
sudo apt install asterisk asterisk-modules

# Copy configuration
sudo cp docker-asterisk/asterisk-config/* /etc/asterisk/
sudo systemctl restart asterisk
```

#### Linux
```bash
# Ubuntu/Debian
sudo apt install asterisk asterisk-modules

# CentOS/RHEL  
sudo yum install asterisk

# Copy configuration
sudo cp docker-asterisk/asterisk-config/* /etc/asterisk/
sudo systemctl restart asterisk
```

### Option 3: Simulation Mode (No Asterisk Required)

Perfect for development and testing without Asterisk:

1. **Keep AMI disabled**:
   ```bash
   # In .env file
   AMI_ENABLED=false
   ```

2. **Use the AMI event simulator**:
   ```bash
   node simulate-ami-events.mjs
   ```

## 🧪 Testing Your Setup

### Test AMI Connection
```bash
node test-ami-connection.mjs
```

### Test with Simulation
```bash
# Terminal 1: Start server
npm run server

# Terminal 2: Start frontend  
npm run dev

# Terminal 3: Simulate AMI events
node simulate-ami-events.mjs
```

### Test with Real Asterisk
```bash
# After setting up Asterisk:
node test-ami-connection.mjs

# If successful, enable AMI:
# Set AMI_ENABLED=true in .env
# Restart server
```

## 📊 Real-Time Features

When AMI is enabled, your dashboard will show:

### Live Call Events
- 📞 **Incoming calls** appear instantly in queue
- ✅ **Agent connections** update in real-time  
- 🏁 **Call completions** with talk times
- ❌ **Abandoned calls** with wait times

### Agent Status Updates
- 🟢 **Available** - Ready for calls
- 🔵 **Busy** - On active call
- 🟡 **Paused** - Break/unavailable
- 🔴 **Offline** - Not logged in

### Queue Statistics
- **Real-time metrics** for each queue
- **Average wait times** 
- **Calls answered/abandoned**
- **Agent performance** data

## 🔍 Debugging

### Enable AMI Debug Logging
```bash
# In .env file
AMI_DEBUG=true
```

### Check Server Logs
```bash
# Watch server output for AMI events
tail -f server.log
```

### Verify Asterisk Status
```bash
# Check if Asterisk is running
sudo systemctl status asterisk

# Check AMI port
netstat -an | grep 5038

# Test AMI manually
telnet localhost 5038
```

## 🎭 Simulation vs Real AMI

| Feature | Simulation Mode | Real AMI Mode |
|---------|----------------|---------------|
| **Setup** | No Asterisk needed | Requires Asterisk |
| **Events** | Realistic fake events | Real call events |
| **Testing** | Perfect for development | Production-ready |
| **SIP Clients** | Not supported | Full SIP support |
| **Call Audio** | No audio | Real audio calls |

## 🚀 Next Steps

1. **Choose your setup option** (Docker recommended)
2. **Test the connection** with `test-ami-connection.mjs`
3. **Configure SIP clients** (see `ZOIPER_SETUP.md`)
4. **Make test calls** and watch the dashboard update!

## 🆘 Troubleshooting

### Common Issues

**AMI Connection Failed**
- Check if Asterisk is running: `sudo systemctl status asterisk`
- Verify AMI port: `netstat -an | grep 5038`
- Check credentials in `/etc/asterisk/manager.conf`

**No Events Received**
- Enable AMI debug: `AMI_DEBUG=true`
- Check AMI permissions in `manager.conf`
- Verify queue configuration in `queues.conf`

**Docker Issues**
- Ensure Docker Desktop is running
- Check container logs: `docker logs call-center-asterisk`
- Verify port mapping: `docker ps`

### Getting Help

1. Check server logs for AMI connection status
2. Run `node test-ami-connection.mjs` for diagnostics
3. Use simulation mode for development: `AMI_ENABLED=false`
4. Enable debug logging: `AMI_DEBUG=true`

---

🎉 **Your dashboard is ready for real-time AMI integration!**

Choose simulation mode for immediate testing, or set up Asterisk for production use.