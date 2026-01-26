# Asterisk Call Center Dashboard

A real-time web dashboard for monitoring Asterisk call center operations with live updates, queue statistics, and agent status tracking.

## Features

- Real-time call monitoring with Socket.io
- Live queue statistics for multiple departments (Sales, Support, Accounting)
- Agent status tracking and availability
- Active calls and queued calls display
- Average wait time calculation
- Live charts and visualizations using Chart.js
- Database persistence with Supabase
- Simulation mode for testing without Asterisk

## Tech Stack

### Backend
- Node.js with Express
- Socket.io for real-time updates
- Asterisk Manager Interface (AMI) integration
- Supabase for data persistence

### Frontend
- React with TypeScript
- Tailwind CSS for styling
- Chart.js for data visualization
- Socket.io client for real-time updates
- Lucide React for icons

## Prerequisites

- Node.js 18+ and npm
- Supabase account (free tier works)
- Asterisk PBX with AMI enabled (optional - simulation mode available)

## Installation

### 1. Clone and Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the project root (copy from `.env.example`):

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
# Supabase Configuration
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# Backend Server
PORT=3001
CLIENT_URL=http://localhost:5173

# Asterisk AMI (set AMI_ENABLED=false for simulation mode)
AMI_HOST=localhost
AMI_PORT=5038
AMI_USERNAME=dashboard
AMI_PASSWORD=your_secure_password
AMI_ENABLED=false

# Frontend API URLs
VITE_API_URL=http://localhost:3001
VITE_SOCKET_URL=http://localhost:3001
```

### 3. Set Up Supabase

The database schema is automatically created via migration. The following tables are created:

- **agents**: Agent information and status
- **calls**: Call records and history
- **queue_stats**: Aggregated queue statistics

Sample agents are automatically inserted.

### 4. Configure Asterisk AMI (Optional)

If connecting to a real Asterisk server, follow the configuration guide in `asterisk-ami-config.md`.

For testing, leave `AMI_ENABLED=false` to use simulation mode.

## Running the Application

### Development Mode

You need to run both the backend server and frontend development server:

**Terminal 1 - Backend Server:**
```bash
npm run server
```

**Terminal 2 - Frontend Dev Server:**
```bash
npm run dev
```

The dashboard will be available at `http://localhost:5173`

### Production Build

```bash
npm run build
npm run preview
```

## Testing with Simulation Mode

When `AMI_ENABLED=false`, you can use the API endpoints to simulate calls:

### Simulate Incoming Call

```bash
curl -X POST http://localhost:3001/api/simulate-call \
  -H "Content-Type: application/json" \
  -d '{"queue": "Sales", "callerNumber": "555-1234"}'
```

Response:
```json
{"success": true, "callId": "SIM-1234567890-abc123"}
```

### Simulate Agent Answering

```bash
curl -X POST http://localhost:3001/api/simulate-answer \
  -H "Content-Type: application/json" \
  -d '{"callId": "SIM-1234567890-abc123", "agentExtension": "101"}'
```

### Simulate Call Hangup

```bash
curl -X POST http://localhost:3001/api/simulate-hangup \
  -H "Content-Type: application/json" \
  -d '{"callId": "SIM-1234567890-abc123"}'
```

## Dashboard Features

### Stats Cards
- **Active Calls**: Number of calls currently being handled by agents
- **Calls in Queue**: Number of calls waiting for an agent
- **Avg Wait Time**: Average time callers spend waiting
- **Total Calls**: Total number of calls received

### Queue Statistics Chart
Real-time bar chart showing:
- Answered calls per queue
- Calls currently in queue
- Abandoned calls per queue

### Agent Status
Live list of all agents showing:
- Agent name and extension
- Current status (Available, Busy, Paused, Unavailable)
- Visual status indicators

### Call Lists
- **Active Calls**: Calls currently being handled with agent info
- **Calls in Queue**: Waiting calls with wait time and position

## API Endpoints

### GET /api/health
Health check endpoint

**Response:**
```json
{
  "status": "ok",
  "amiConnected": false
}
```

### GET /api/dashboard
Get current dashboard state

**Response:**
```json
{
  "agents": [...],
  "activeCalls": [...],
  "queuedCalls": [...],
  "queueStats": {...}
}
```

### POST /api/simulate-call
Simulate an incoming call (simulation mode)

**Request Body:**
```json
{
  "queue": "Sales",
  "callerNumber": "555-1234"
}
```

### POST /api/simulate-answer
Simulate agent answering a call (simulation mode)

**Request Body:**
```json
{
  "callId": "SIM-xxx",
  "agentExtension": "101"
}
```

### POST /api/simulate-hangup
Simulate call hangup (simulation mode)

**Request Body:**
```json
{
  "callId": "SIM-xxx"
}
```

## Socket.io Events

### Client Receives

#### dashboard-update
Real-time dashboard updates

**Payload:**
```json
{
  "activeCalls": [...],
  "queuedCalls": [...],
  "queueStats": {...},
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

#### ami-status
AMI connection status changes

**Payload:**
```json
{
  "connected": true
}
```

## Project Structure

```
.
├── server/
│   └── index.js                 # Express + Socket.io server
├── src/
│   ├── components/
│   │   ├── Dashboard.tsx        # Main dashboard component
│   │   ├── StatsCard.tsx        # Metric cards
│   │   ├── QueueChart.tsx       # Bar chart component
│   │   ├── AgentList.tsx        # Agent status list
│   │   └── CallList.tsx         # Call display component
│   ├── App.tsx                  # Root component
│   └── main.tsx                 # Entry point
├── asterisk-ami-config.md       # AMI configuration guide
├── .env.example                 # Environment variables template
└── README.md                    # This file
```

## Database Schema

### agents
- `id`: UUID primary key
- `name`: Agent display name
- `extension`: Agent extension number
- `status`: Current status
- `current_call_id`: Reference to active call
- `login_time`: Login timestamp
- `updated_at`: Last update timestamp

### calls
- `id`: UUID primary key
- `call_id`: Asterisk unique call ID
- `caller_number`: Caller phone number
- `queue`: Queue name
- `status`: Call status
- `agent_id`: Assigned agent
- `queue_time`: Time in queue (seconds)
- `talk_time`: Call duration (seconds)
- `wait_start`: Queue entry time
- `answered_at`: Answer timestamp
- `ended_at`: End timestamp

### queue_stats
- `id`: UUID primary key
- `queue`: Queue name
- `calls_received`: Total calls
- `calls_answered`: Answered calls
- `calls_abandoned`: Abandoned calls
- `avg_wait_time`: Average wait time
- `avg_talk_time`: Average talk time
- `timestamp`: Stats timestamp

## Troubleshooting

### Backend won't connect to Asterisk
1. Verify AMI is enabled in Asterisk
2. Check AMI credentials in `.env`
3. Ensure firewall allows port 5038
4. Review `asterisk-ami-config.md`

### Frontend not receiving updates
1. Check Socket.io connection in browser console
2. Verify VITE_SOCKET_URL in `.env`
3. Ensure backend server is running
4. Check CORS settings

### Charts not updating
1. Verify Chart.js is installed
2. Check browser console for errors
3. Ensure data is being received via Socket.io

## Production Deployment

1. Set `NODE_ENV=production`
2. Configure production Supabase credentials
3. Set up proper Asterisk AMI security (see `asterisk-ami-config.md`)
4. Use a process manager (PM2, systemd)
5. Set up reverse proxy (nginx, Apache)
6. Enable HTTPS/WSS for Socket.io
7. Configure firewall rules

### Example PM2 Configuration

```bash
# Start backend
pm2 start server/index.js --name call-center-backend

# Serve frontend (after build)
pm2 start "npx serve -s dist -l 5173" --name call-center-frontend
```

## License

MIT

## Support

For issues and questions, please refer to the documentation files:
- `README.md` - This file
- `asterisk-ami-config.md` - Asterisk configuration guide
