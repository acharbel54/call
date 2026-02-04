# Asterisk Call Center Dashboard

A **demo-ready** real-time web dashboard for monitoring Asterisk call center operations with live updates, queue statistics, and agent status tracking. Optimized for impressive live presentations and demonstrations.

## ✨ Demo Features

### 🎬 Presentation Ready
- **One-command launch**: `npm run start`
- **Automated demo simulation**: `npm run demo`
- **Quick reset functionality**: Reset button in UI
- **Professional animations**: Smooth counters and transitions
- **Dark/Light theme toggle**: Modern, accessible design

### 🚀 Live Demo Controls
- **Simulate Call**: Generate individual incoming calls
- **Multi-Call**: Simulate multiple calls at once
- **Reset Simulation**: Clear demo data instantly
- **Real-time Updates**: No page refresh needed

### 🎨 Visual Enhancements
- **Animated counters**: Numbers animate when changing
- **Status indicators**: Pulsing dots for agent availability  
- **Live timers**: Real-time call duration tracking
- **Hover effects**: Interactive card animations
- **Color-coded queues**: Intuitive visual organization

## 🚀 Quick Demo Start

### Option 1: Complete Demo Setup
```bash
npm run start
```
This launches both backend and frontend, then visit http://localhost:5173

### Option 2: Automated Call Simulation
```bash
# Terminal 1: Start servers
npm run start

# Terminal 2: Run demo simulation
npm run demo
```

### Option 3: Quick 3-Call Demo
```bash
npm run demo:quick
```

## 📊 Demo Scenarios

### 5-Step Presentation Flow
1. **Empty Dashboard**: Show clean, professional interface
2. **Incoming Calls**: Simulate calls with live updates
3. **Agent Responses**: Watch agents answer and status changes
4. **Call Completion**: See metrics update in real-time
5. **Reset & Repeat**: Quick reset for multiple demos

See [DEMO_GUIDE.md](DEMO_GUIDE.md) for detailed presentation instructions.

## 🛠️ New API Endpoints

### Simulation Control
- `POST /api/simulate-all` - Simulate multiple calls at once
- `GET /api/agent-summary` - Get detailed agent statistics  
- `POST /api/reset-simulation` - Clear all simulation data

### Enhanced Logging
All endpoints now include detailed console logging with emojis for easy monitoring during demos.

## 🎯 Tech Stack Enhancements

### Frontend Improvements
- **React 18** with TypeScript
- **Animated components** with smooth transitions
- **Theme switching** (Dark/Light mode)
- **Real-time Socket.io** updates
- **Tailwind CSS** with custom animations
- **Chart.js** with enhanced styling

### Backend Optimizations  
- **Express + Socket.io** for real-time updates
- **Enhanced error handling** with detailed logging
- **Simulation endpoints** for demo purposes
- **Supabase integration** with test data
- **Asterisk AMI** support (optional)

## 📁 Project Structure

```
├── src/
│   ├── components/
│   │   ├── Dashboard.tsx        # Main dashboard with theme support
│   │   ├── StatsCard.tsx        # Animated metric cards
│   │   ├── QueueChart.tsx       # Enhanced bar chart
│   │   ├── AgentList.tsx        # Agent status with animations
│   │   └── CallList.tsx         # Live call tracking
│   └── index.css                # Custom animations & themes
├── server/
│   └── index.js                 # Enhanced API server
├── supabase/migrations/         # Database schema + test data
├── start.sh                     # One-command launcher
├── simulate-demo.js             # Automated demo script
├── DEMO_GUIDE.md               # Complete presentation guide
└── package.json                # Updated with demo scripts
```

## 🎨 Theme Support

Toggle between professional dark and light themes:
- **Dark Mode**: Modern glass-morphism with gradients
- **Light Mode**: Clean, accessible design
- **Smooth transitions**: Animated theme switching
- **Consistent branding**: Professional appearance in both modes

## 📊 Enhanced Metrics

### Real-time Statistics
- **Active Calls**: Live count with animations
- **Queue Depth**: Real-time waiting calls
- **Average Wait Time**: Calculated live
- **Agent Status**: Animated availability indicators

### Visual Improvements
- **Color-coded queues**: Sales (Blue), Support (Green), Accounting (Purple)
- **Status animations**: Pulsing available, ping for busy
- **Live timers**: Real-time call duration tracking
- **Smooth charts**: Enhanced Chart.js styling

## 🔧 Demo Scripts

### Available Commands
```bash
npm run start          # Launch complete demo environment
npm run demo           # Run full 8-call simulation
npm run demo:quick     # Quick 3-call demo
npm run demo:reset     # Reset simulation data
npm run server         # Backend only
npm run dev            # Frontend only
```

### Manual API Testing
```bash
# Simulate single call
curl -X POST http://localhost:3001/api/simulate-call \
  -H "Content-Type: application/json" \
  -d '{"queue": "Sales", "callerNumber": "555-1234"}'

# Simulate multiple calls
curl -X POST http://localhost:3001/api/simulate-all \
  -H "Content-Type: application/json" \
  -d '{"count": 5}'

# Get agent summary
curl http://localhost:3001/api/agent-summary
```

## 🎬 Presentation Tips

### For Live Demos
- Use `npm run start` for reliable one-command setup
- Practice the 5-step demo flow beforehand
- Keep the demo guide handy for talking points
- Use the reset button between demo runs

### Key Selling Points
- **Real-time updates** without page refresh
- **Professional design** that agents want to use
- **Scalable architecture** for growing call centers
- **Easy integration** with existing Asterisk systems

## 🔍 Monitoring & Debugging

### Enhanced Logging
The server now provides detailed console output:
- 📞 Call events with emojis
- 👤 Agent status changes
- 📊 Statistics updates
- ❌ Error handling with context

### Health Checks
```bash
curl http://localhost:3001/api/health
```

## 🚀 Production Deployment

### Environment Setup
1. Configure production Supabase credentials
2. Set up proper Asterisk AMI security
3. Use process manager (PM2, systemd)
4. Configure reverse proxy (nginx)
5. Enable HTTPS/WSS for Socket.io

### Performance Optimizations
- Optimized animations for smooth 60fps
- Efficient Socket.io event handling
- Minimal re-renders with React optimization
- Compressed assets and lazy loading

## 📈 What's New in This Version

### Frontend Enhancements
- ✅ Animated counter components
- ✅ Dark/Light theme toggle
- ✅ Enhanced visual indicators
- ✅ Smooth hover animations
- ✅ Real-time timer updates
- ✅ Professional color schemes

### Backend Improvements  
- ✅ New simulation endpoints
- ✅ Enhanced error handling
- ✅ Detailed logging with emojis
- ✅ Agent summary statistics
- ✅ Reset functionality

### Demo Infrastructure
- ✅ One-command launcher script
- ✅ Automated simulation script
- ✅ Comprehensive demo guide
- ✅ Test data generation
- ✅ Quick reset capabilities

## 🎯 Perfect for Demonstrations

This dashboard is now optimized for impressive live presentations:
- **Reliable**: One-command setup that works every time
- **Visual**: Smooth animations and professional design
- **Interactive**: Real-time updates that wow audiences
- **Flexible**: Multiple demo scenarios and reset options
- **Professional**: Enterprise-ready appearance and functionality

---

## 🎉 Ready to Impress!

Your Call Center Dashboard is now fully optimized for stunning live demonstrations. The combination of smooth animations, real-time updates, and professional design will showcase the power of modern web applications.

**Start your demo**: `npm run start`  
**Run simulation**: `npm run demo`  
**View dashboard**: http://localhost:5173

Good luck with your presentation! 🚀
