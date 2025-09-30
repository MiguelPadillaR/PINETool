#!/bin/bash

# EXAMPLE: bash path/to/install-LinuxMacOS.sh
# YOU MUST RUN IT FROM THE ROOT DIR

# Initialize submodules
git submodule update --init --recursive

# BACKEND SETUP
# Determine the operating system
OS=$(uname)
echo "Operating system detected: $OS"
VENV_DIR="PINETool-Backend/venv"

# Find the correct Python executable (either python3 or python)
if command -v python3 &>/dev/null; then
    PYTHON_EXECUTABLE=$(command -v python3)
elif command -v python &>/dev/null; then
    PYTHON_EXECUTABLE=$(command -v python)
else
    echo "Python is not installed on this system. Please install Python 3.x to proceed."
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

# Create virtual environment using the determined Python executable
echo "Creating virtual environment..."
$PYTHON_EXECUTABLE -m virtualenv "$VENV_DIR" && echo "Virtual environment created." || { echo "Failed to create virtual environment"; exit 1; }

# Activate virtual environment
echo "Activating virtual environment..."
source "$VENV_DIR/bin/activate" || { echo "Failed to activate virtual environment"; exit 1; }

# Install pip if missing (ensurepip) using the determined Python executable
$PYTHON_EXECUTABLE -m ensurepip --default-pip || { echo "Failed to install pip"; exit 1; }

# Upgrade pip to the latest version
pip install --upgrade pip || { echo "Failed to upgrade pip"; exit 1; }

# Install setuptools to avoid potential issues during requirements installation
# echo "Installing setuptools..."
# pip install setuptools && echo "Setuptools installed successfully!"|| { echo "Failed to install wheel"; exit 1; }
# echo "Upgrading setuptools..."
# pip install --upgrade pip setuptools && echo "Setuptools upgraded successfully!"


# Install wheel to avoid potential issues during requirements installation
# echo "Installing wheel..."
# pip install setuptools wheel || { echo "Failed to install wheel"; exit 1; }

# Install specific packages manually
manual_packages=("flask" "flask_cors" "cors" "pandas" "paramiko" "bio")
for pkg in "${manual_packages[@]}"; do
    pip install "$pkg" || { echo "Failed to install $pkg"; exit 1; }
done

# Install requirements using the determined Python executable
echo "Installing all requirements for the server..."
cd PINETool-Backend || { echo "Failed to change directory to PINETool-Backend"; exit 1; }
pip install --no-binary :all: -r requirements.txt && echo "Backend requirements installed." || { echo "Failed to install backend requirements"; exit 1; }

cd ..

# PICASSO SETUP
# Set credentials and run file
echo
echo
read -p "Enter Picasso username: " user

# Upload install file to Picasso
# Upload all scripts to Picasso
echo
echo "Uploading PINETool scripts..."
scp -r scripts "$user@picasso.scbi.uma.es:scripts"
# Previous lines on main file...
echo "Done!"
echo

# Connect to Picasso and execute the script (needs password)
ssh "$user@picasso.scbi.uma.es" << 'COMMANDS'
chmod +x create_picasso_folders.sh
bash create_picasso_folders.sh
rm create_picasso_folders.sh  # Clean up the script after execution
COMMANDS

read -n 1 -s -r -p "Press any key to exit..."
echo  # Move to a new line for better formatting
