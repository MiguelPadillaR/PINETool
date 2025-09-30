#!/usr/bin/env bash

## EXAMPLE: bash path/to/install-Windows.sh
## YOU MUST RUN IT FROM THE ROOT DIR

# Initialize submodules
git submodule update --init --recursive

# BACKEND SETUP
# Determine the operating system
OS=$(uname)
echo "Operating system detected: $OS"
VENV_DIR="PINETool-Backend/venv"

# Find Python executable (either python.exe or python3.exe)
if [ "$OS" == "MINGW64_NT-10.0" ]; then
    if where python.exe &>/dev/null; then
        PYTHON_EXECUTABLE=$(where python.exe | head -n 1)
    elif where python3.exe &>/dev/null; then
        PYTHON_EXECUTABLE=$(where python3.exe | head -n 1)
    else
        echo "Python is not installed on this system. Please install Python 3.x to proceed."
        exit 1
    fi
else
    echo "This script is intended to be run on Windows systems."
    exit 1
fi
echo "Python found at: $PYTHON_EXECUTABLE"

# Get Python version and ensure it's 3.x
PYTHON_VERSION=$($PYTHON_EXECUTABLE -c 'import sys; print(".".join(map(str, sys.version_info[:2])))')
if [[ "$PYTHON_VERSION" < "3" ]]; then
    echo "Python 3.x is required. Current version is $PYTHON_VERSION."
    exit 1
fi
echo "Python version: $PYTHON_VERSION"

# Create virtual environment
echo "Creating virtual environment..."
"$PYTHON_EXECUTABLE" -m venv "$VENV_DIR" && echo "Virtual environment created." || { echo "Failed to create virtual environment"; exit 1; }

# Activate virtual environment
echo "Activating virtual environment..."
source "$VENV_DIR/Scripts/activate" || { echo "Failed to activate virtual environment"; exit 1; }

# Install pip if missing (ensurepip)
"$PYTHON_EXECUTABLE" -m ensurepip --default-pip || { echo "Failed to install pip"; exit 1; }

# Upgrade pip to the latest version
pip install --upgrade pip || { echo "Failed to upgrade pip"; exit 1; }

# Install wheel to avoid potential issues during requirements installation
pip install wheel || { echo "Failed to install wheel"; exit 1; }

# Install requirements
echo "Installing all requirements for the server..."
cd PINETool-Backend || { echo "Failed to change directory to PINETool-Backend"; exit 1; }
pip install -r requirements.txt && echo "Backend requirements installed." || { echo "Failed to install backend requirements"; exit 1; }

# Install specific packages manually
manual_packages=("flask" "flask_cors" "pandas" "paramiko")
for pkg in "${manual_packages[@]}"; do
    pip install "$pkg" || { echo "Failed to install $pkg"; exit 1; }
done
cd ..

# FRONTEND SETUP
echo "Setting up frontend..."
cd PINETool-Frontend || { echo "Failed to change directory to PINETool-Frontend"; exit 1; }

# Install Angular CLI
echo "Installing Angular CLI..."
npm install -g @angular/cli || { echo "Failed to install Angular CLI"; exit 1; }

# Install all dependencies
echo "Installing all frontend dependencies..."
npm install || { echo "Failed to install frontend dependencies"; exit 1; }

cd ..
echo "Frontend setup complete!"
