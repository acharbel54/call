# Zoiper Configuration for Call Center Testing

This guide will help you configure Zoiper to test your real-time call center dashboard with actual SIP calls.

## 📱 Download Zoiper

1. **Download Zoiper 5**: https://www.zoiper.com/en/voip-softphone/download/current
2. **Install** on your computer or mobile device
3. **Launch** Zoiper

## 🔧 Configure SIP Accounts

### Account 1: Agent Awa Diop (Extension 101)

1. **Create Account** → **SIP**
2. **Account Configuration**:
   - **Domain**: `localhost` (or your server IP like `192.168.1.100`)
   - **Username**: `101`
   - **Password**: `agent101`
   - **Caller ID**: `Awa Diop`

3. **Advanced Settings**:
   - **Outbound Proxy**: Same as domain
   - **Port**: `5060`
   - **Transport**: `UDP`

### Account 2: Agent Mamadou Ndiaye (Extension 102)

1. **Create Account** → **SIP**
2. **Account Configuration**:
   - **Domain**: `localhost`
   - **Username**: `102`
   - **Password**: `agent102`
   - **Caller ID**: `Mamadou Ndiaye`

### Account 3: Agent Fatou Fall (Extension 103)

1. **Create Account** → **SIP**
2. **Account Configuration**:
   - **Domain**: `localhost`
   - **Username**: `103`
   - **Password**: `agent103`
   - **Caller ID**: `Fatou Fall`

### Account 4: Agent Ousmane Ba (Extension 104)

1. **Create Account** → **SIP**
2. **Account Configuration**:
   - **Domain**: `localhost`
   - **Username**: `104`
   - **Password**: `agent104`
   - **Caller ID**: `Ousmane Ba`

## 🧪 Testing Scenarios

### Test 1: Basic Queue Call

1. **Setup**: Configure 2 Zoiper clients (e.g., 101 and 102)
2. **Action**: From client 101, dial `200` (Sales queue)
3. **Expected**: 
   - Dashboard shows call in queue
   - Call routes to available agent (102)
   - Dashboard shows call as active
   - Hang up to complete call

### Test 2: Multiple Queue Testing

1. **Sales Queue**: Dial `200`
2. **Support Queue**: Dial `201`  
3. **Accounting Queue**: Dial `202`
4. **Expected**: Dashboard shows calls in respective queues

### Test 3: Agent Status Testing

1. **Login** as agent in dashboard
2. **Change status** to "Paused"
3. **Make call** to queue
4. **Expected**: Call should not route to paused agent

### Test 4: Real-Time Updates

1. **Open dashboard** in browser
2. **Make multiple calls** from different Zoiper clients
3. **Answer/hang up** calls
4. **Expected**: Dashboard updates instantly without refresh

## 📞 Dial Plan Reference

| Extension | Purpose | Description |
|-----------|---------|-------------|
| `101-104` | Agent Extensions | Direct calls to agents |
| `200` | Sales Queue | Routes to Sales team |
| `201` | Support Queue | Routes to Support team |
| `202` | Accounting Queue | Routes to Accounting team |

## 🔍 Troubleshooting

### Registration Issues

**Problem**: Zoiper shows "Registration Failed"

**Solutions**:
1. Check server IP address
2. Verify Asterisk is running: `sudo systemctl status asterisk`
3. Check SIP configuration: `asterisk -rx "sip show peers"`
4. Verify firewall allows port 5060

### Call Issues

**Problem**: Calls don't connect

**Solutions**:
1. Check extensions are registered: `asterisk -rx "sip show peers"`
2. Verify queue configuration: `asterisk -rx "queue show"`
3. Check Asterisk logs: `tail -f /var/log/asterisk/full`

### Audio Issues

**Problem**: No audio during calls

**Solutions**:
1. Check codec configuration (allow ulaw, alaw)
2. Verify RTP ports (10000-20000) are open
3. Check NAT settings in Zoiper
4. Test with different audio devices

## 🎯 Expected Results

After successful configuration:

- ✅ **Registration**: All Zoiper clients show "Registered"
- ✅ **Queue Calls**: Calls to 200/201/202 enter queues
- ✅ **Agent Calls**: Direct calls to 101-104 work
- ✅ **Dashboard Updates**: Real-time updates on call status
- ✅ **Call Routing**: Automatic routing to available agents
- ✅ **Statistics**: Live queue and agent statistics

## 📊 Dashboard Features to Test

1. **Real-Time Call List**: See calls appear instantly
2. **Queue Statistics**: Watch wait times and counts
3. **Agent Status**: See agent availability changes
4. **Call Routing**: Observe automatic call distribution
5. **Performance Metrics**: Monitor answer rates and times

## 🚀 Advanced Testing

### Load Testing
- Configure multiple Zoiper instances
- Make simultaneous calls to different queues
- Test system performance under load

### Failover Testing
- Disconnect agents during calls
- Test call abandonment scenarios
- Verify proper cleanup and statistics

### Integration Testing
- Test with external SIP providers
- Configure trunk connections
- Test inbound/outbound call routing

## 📱 Mobile Testing

For mobile testing:
1. **Download Zoiper** on iOS/Android
2. **Configure** same SIP accounts
3. **Test** over WiFi and cellular
4. **Verify** call quality and dashboard updates

Your call center dashboard is now ready for comprehensive real-time testing with Zoiper!