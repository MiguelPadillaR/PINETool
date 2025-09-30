#!/bin/bash
# Get directories
fe="PINETool-Frontend"
fecmd="ng serve"
be="PINETool-Backend"
becmd="source venv/bin/activate && python server.py"

# Check the operating system
if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS
    osascript -e "tell application \"Terminal\" to do script \"cd '$PWD/$fe' && $fecmd\""
    osascript -e "tell application \"Terminal\" to do script \"cd '$PWD/$be' && $becmd\""
    sleep 10
    open "http://localhost:4200"
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    # Linux
    xterm -hold -e "bash -c 'cd \"$PWD/$fe\" && $fecmd'" &
    xterm -hold -e "bash -c 'cd \"$PWD/$be\" && $becmd'" &
    sleep 10
    xdg-open "http://localhost:4200"
else
    echo "Unsupported operating system"
fi
