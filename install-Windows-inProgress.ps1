# PowerShell Script for Windows (install-Windows.ps1)

# Check for Python installation and version
$pythonPath = ""
if (Get-Command python3 -ErrorAction SilentlyContinue) {
    $pythonPath = "python3"
} elseif (Get-Command python -ErrorAction SilentlyContinue) {
    $pythonPath = "python"
} else {
    Write-Output "Python is not installed on this system. Please install Python 3.x to proceed."
    exit
}

$pythonVersion = & $pythonPath -c "import sys; print('{}.{}'.format(sys.version_info[0], sys.version_info[1]))"
if ([version]$pythonVersion -lt [version]"3.0") {
    Write-Output "Python 3.x is required. Current version is $pythonVersion."
    exit
}
Write-Output "Python found at: $pythonPath"
Write-Output "Python version: $pythonVersion"

# Create virtual environment
$venvDir = "PINETool-Backend\venv"
Write-Output "Creating virtual environment..."
& $pythonPath -m venv $venvDir
if (!(Test-Path "$venvDir\Scripts\Activate.ps1")) {
    Write-Output "Failed to create virtual environment"
    exit
} else {
    Write-Output "Virtual environment created."
}

# Activate virtual environment
Write-Output "Activating virtual environment..."
& "$venvDir\Scripts\Activate.ps1"

# Install pip if missing
& $pythonPath -m ensurepip --default-pip

# Upgrade pip and install wheel
& pip install --upgrade pip
& pip install wheel

# Install requirements
Write-Output "Installing backend requirements..."
Set-Location "PINETool-Backend"
& pip install -r requirements.txt

# Install additional packages manually
$manualPackages = @("flask", "flask_cors", "cors", "pandas", "paramiko")
foreach ($pkg in $manualPackages) {
    & pip install $pkg
}
Set-Location ..

# Setup for remote server
Write-Output "Setting up files for remote server access..."
$picassoUser = Read-Host -Prompt "Enter Picasso username"
$remotePath = "$picassoUser@picasso.scbi.uma.es:scripts"

# PowerShell requires SSH to be installed on the system or a third-party tool
if (!(Get-Command ssh -ErrorAction SilentlyContinue)) {
    Write-Output "SSH is not installed on this system. Please install OpenSSH or an SSH client."
    exit
}

# Upload scripts to Picasso (requires SSH client)
Write-Output "Uploading PINETool scripts..."
ssh $remotePath -Command {
    mkdir -p "PINETool_picasso"
    Move-Item -Path "scripts" -Destination "PINETool_picasso"
}

# Run the remote setup script
Write-Output "Connecting to Picasso to run setup script..."
ssh $picassoUser@picasso.scbi.uma.es "bash ~/PINETool_picasso/create_picasso_folders.sh"
Write-Output "Remote setup complete."

Read-Host -Prompt "Press Enter to exit"
