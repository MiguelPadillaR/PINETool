#!/bin/bash

# EXAMPLE: sh upload_file.sh

# Check if the correct number of arguments is provided
if [ "$#" -ne 2 ]; then
    echo "Usage: $0 <local_file> <remote_directory>"
    exit 1
fi
curr_dir=pwd
# SIEMPRE PONER ESTO DESDE PYTHON ANTES DE LANZAR EL COMANDO QUE SEA:
cd PINETool_picasso/data/

# Get command arguments
local_file="$1"
remote_directory="$4"

# Create remote directory if needed
[ -d $remote_directory ] || mkdir -p "$remote_directory"

# Use scp to copy the file to the remote server
scp "$local_file" "$(whoami)@$(hostname):$remote_directory"
