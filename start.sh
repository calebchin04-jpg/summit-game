#!/bin/bash
# Kill any existing process on port 3000
lsof -ti:3000 | xargs kill -9 2>/dev/null

# Install server dependencies if needed
cd "$(dirname "$0")/server"
if [ ! -d "node_modules" ]; then
  echo "Installing server dependencies..."
  npm install
fi

# Start the Node.js server (serves static files + websocket)
node index.js &
SERVER_PID=$!

# Wait for server to start
sleep 1.5

# Open in default browser
open http://localhost:3000

echo "Summit game running at http://localhost:3000 (PID: $SERVER_PID)"
echo "Press Ctrl+C to stop."
wait $SERVER_PID
