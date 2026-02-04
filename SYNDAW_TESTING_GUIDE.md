# 📞 Testing Real-Time Dashboard with `syndaw` SIP Client

Your `syndaw` SIP extension is configured on your Asterisk server but currently offline. Here's how to connect and test the real-time dashboard.

## 🔧 Step 1: Connect Your SIP Client

### Option A: Using a SIP Phone App (Recommended)

**Download a SIP client:**
- **Zoiper** (Free) - https://www.zoiper.com/
- **X-Lite** (Free) - https://www.counterpath.com/x-lite/
- **3CX Phone** (Free) - https://www.3cx.com/phone/

**Configure the SIP client:**
```
Server/Domain: 10.160.3.79
Port: 5060
Username: syndaw
Password: [Ask your Asterisk admin for syndaw password]
Display Name: Syndaw User
```

### Option B: Using Existing SIP Client

If you already have a SIP client configured for `syndaw`:
1. **Check connection settings**:
   - Server: `10.160.3.79:5060`
   - Username: `syndaw`
   - Make sure it's registered (green status)

2. **Re-register if needed**:
   - Restart your SIP client
   - Check network connectivity to VMware server

## 🎯 Step 2: Test Real-Time Dashboard

Once `syndaw` is registered, you can test these scenarios:

### Test 1: Make an Outbound Call
```bash
# From syndaw, call another extension (if available)
# Dial: medoune, syndaw2, or any other extension
```

### Test 2: Simulate Queue Call
```bash
# If queues are configured, dial queue numbers
# Example: 200 (Sales), 201 (Support), 202 (Accounting)
```

### Test 3: Call Between Extensions
```bash
# From syndaw, call: syndaw2
# This will create AMI events that your dashboard will show
```

## 📊 What to Watch For

### In Your Dashboard (http://localhost:5174/)
- **Active Calls**: Should show when call starts
- **Agent Status**: Should update when syndaw makes/receives calls
- **Real-time Updates**: Call progress, duration, completion

### In Server Console
You'll see AMI events like:
```
🎯 Processing Newchannel: SIP/syndaw-00000001
🎯 Processing Dial: syndaw calling syndaw2
🎯 Processing Bridge: Call connected
🎯 Processing Hangup: Call completed
```

## 🔍 Step 3: Verify Connection

Run this to check if syndaw is now registered:

```bash
node check-sip-status.mjs
```

You should see:
```
syndaw: ✅ ONLINE (YOUR_IP:PORT)
```

## 🚀 Step 4: Advanced Testing

### Create a Test Call via AMI
```bash
node test-real-call.mjs
```

### Monitor All AMI Events
```bash
# Watch server console for real-time events
# Every call action will generate AMI events
```

## 🆘 Troubleshooting

### If syndaw Won't Register

**Check Asterisk SIP Configuration:**
```bash
# On your VMware server
sudo asterisk -rx "sip show peer syndaw"
sudo asterisk -rx "sip show registry"
```

**Common Issues:**
1. **Wrong password**: Check `/etc/asterisk/sip.conf` for syndaw password
2. **Network issues**: Ping 10.160.3.79 from your client
3. **Firewall**: Port 5060 might be blocked
4. **NAT issues**: Check if behind router/firewall

### If Dashboard Doesn't Update

1. **Check server console**: Should show AMI events
2. **Verify browser**: Open http://localhost:5174/
3. **Check Socket.IO**: Browser console should show connection
4. **AMI debug**: Server shows detailed event logs

## 🎯 Quick Test Sequence

1. **Connect syndaw** to 10.160.3.79:5060
2. **Verify registration**: `node check-sip-status.mjs`
3. **Open dashboard**: http://localhost:5174/
4. **Make a test call** from syndaw to any extension
5. **Watch dashboard** update in real-time!

## 📱 SIP Client Settings Reference

```
Account Name: Syndaw
Server: 10.160.3.79
Port: 5060
Transport: UDP
Username: syndaw
Auth Username: syndaw
Password: [from your Asterisk config]
Display Name: Syndaw User
```

---

**Next**: Once syndaw is registered, make any call and watch your dashboard come alive with real-time updates! 🎉