@echo off

:: Start frontend server
start cmd /k "cd PINETool-Frontend && ng serve"

:: Start backend server
start cmd /k "cd PINETool-Backend && call venv\Scripts\activate.bat && python server.py"

:: Wait for 3 seconds
timeout /t 3

:: Open browser to localhost:4200
start "" "http://localhost:4200"
