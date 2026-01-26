# Quick Start Guide

Get the Asterisk Call Center Dashboard up and running in minutes.

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Configure Environment

Create a `.env` file from the example:

```bash
cp .env.example .env
```

Edit `.env` and add your Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

Get these from your Supabase project settings at: https://app.supabase.com

## Step 3: Database Setup

The database schema is automatically created when you first run the backend. It includes:
- `agents` table with sample agents
- `calls` table for call records
- `queue_stats` table for statistics

## Step 4: Start the Application

Open two terminal windows:

**Terminal 1 - Backend Server:**
```bash
npm run server
```

You should see:
```
Server running on port 3001
AMI connection disabled. Using simulation mode.
```

**Terminal 2 - Frontend:**
```bash
npm run dev
```

You should see:
```
VITE ready in XXXms
➜ Local: http://localhost:5173/
```

## Step 5: Access the Dashboard

Open your browser and navigate to:
```
http://localhost:5173
```

You should see the call center dashboard with:
- Stats cards showing 0 active calls, 0 in queue
- Empty queue statistics chart
- Agent list showing 4 sample agents
- Empty call lists

## Step 6: Test with Simulated Calls

Since AMI is disabled by default, use the simulation API to test:

### Create a call in Sales queue:
```bash
curl -X POST http://localhost:3001/api/simulate-call \
  -H "Content-Type: application/json" \
  -d '{"queue": "Sales", "callerNumber": "555-1001"}'
```

Watch the dashboard update in real-time!

### Answer the call with agent 101:
```bash
curl -X POST http://localhost:3001/api/simulate-answer \
  -H "Content-Type: application/json" \
  -d '{"callId": "CALL_ID_FROM_ABOVE", "agentExtension": "101"}'
```

### End the call:
```bash
curl -X POST http://localhost:3001/api/simulate-hangup \
  -H "Content-Type: application/json" \
  -d '{"callId": "CALL_ID_FROM_ABOVE"}'
```

### Quick Test Script:
```bash
# 1. Create call
RESPONSE=$(curl -s -X POST http://localhost:3001/api/simulate-call \
  -H "Content-Type: application/json" \
  -d '{"queue": "Sales", "callerNumber": "555-1001"}')

CALL_ID=$(echo $RESPONSE | grep -o '"callId":"[^"]*' | cut -d'"' -f4)
echo "Created call: $CALL_ID"

# 2. Wait 5 seconds (watch dashboard)
sleep 5

# 3. Answer call
curl -X POST http://localhost:3001/api/simulate-answer \
  -H "Content-Type: application/json" \
  -d "{\"callId\": \"$CALL_ID\", \"agentExtension\": \"101\"}"
echo "Call answered by agent 101"

# 4. Wait 10 seconds (watch dashboard)
sleep 10

# 5. Hangup
curl -X POST http://localhost:3001/api/simulate-hangup \
  -H "Content-Type: application/json" \
  -d "{\"callId\": \"$CALL_ID\"}"
echo "Call ended"
```

## Step 7: Connect to Real Asterisk (Optional)

To connect to a real Asterisk server:

1. Configure Asterisk AMI following `asterisk-ami-config.md`
2. Update `.env`:
   ```env
   AMI_HOST=your_asterisk_ip
   AMI_PORT=5038
   AMI_USERNAME=dashboard
   AMI_PASSWORD=your_secure_password
   AMI_ENABLED=true
   ```
3. Restart the backend server

## Troubleshooting

### Dashboard shows "Disconnected"
- Ensure the backend server is running on port 3001
- Check browser console for connection errors
- Verify `VITE_SOCKET_URL=http://localhost:3001` in `.env`

### No real-time updates
- Check that Socket.io is connecting (browser dev tools → Network → WS)
- Verify backend logs show "Client connected"
- Try refreshing the browser

### Database errors
- Verify Supabase credentials are correct
- Check that migrations were applied successfully
- Review Supabase dashboard for RLS policy issues

### Port already in use
- Change `PORT=3001` in `.env` to another port
- Update `VITE_API_URL` and `VITE_SOCKET_URL` accordingly
- Restart both servers

## Next Steps

- Read the full `README.md` for detailed documentation
- Review `asterisk-ami-config.md` for production Asterisk setup
- Customize queues, agents, and styling to match your needs
- Deploy to production following the deployment guide in README.md

## Support

For issues:
1. Check browser console for errors
2. Review backend server logs
3. Verify all environment variables are set correctly
4. Consult the full README.md for detailed troubleshooting
