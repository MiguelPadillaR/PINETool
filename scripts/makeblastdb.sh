#!/bin/bash

## EXAMPLE: sh path/to/makeblast.sh PpinONT_assembly.fasta nucl Pinus_p
## Use only the file name, not the path
## Another function should have uploaded the file to the DB_ORI_DIR automatically


module load blast_plus/2.15.0+
module load anaconda/2022.10
# Check if the correct number of arguments is provided
if [ "$#" -ne 3 ]; then
    echo
    echo "USAGE:"
    echo "$0 <input_fasta_file> <db_type> <title>"
    echo
    exit 1
fi
curr_dir=pwd

# Get command arguments
input="$1"
db_type="$2"
title="$3"

# Set constants
DB_DIR="data/dbs"
DB_ORI_DIR="data/fastaDbFiles"
JSON_FILE="data/dbs/db_list.json"

# Check if db title is already used. Generate db list file if not
if [ -f "$JSON_FILE" ]; then
    db_list=($(jq -c '. | .[]' "$JSON_FILE"))
    # Read the content of the JSON file and extract database names
    database_names=($(jq -r '.[].db_name' "$JSON_FILE"))
else
    echo "" > "$JSON_FILE"
    # initialize empty variables
    db_list=()
    database_names=()
fi

# Check if the provided database name is in the list
shopt -s nocasematch # ignore casing
if [[ " ${database_names[@]} " =~ " $title " ]]; then
    echo "Database name '$title' already exists in the list."
    exit 1
fi
shopt -u nocasematch # reactivate casing detection
    
# Create db directory if needed
[ -d "$DB_DIR" ] || mkdir -p "$DB_DIR"

# Create BLASTdb
echo
pwd
echo "Input file: $DB_ORI_DIR/$input"
echo "DB Type: $db_type"
echo "Title: $title"
echo "Output file: $out"

# Check if input file has been read correctly
if [ -f "$DB_ORI_DIR/$input" ]; then
    echo "FASTA file exists: Yes"
else
    echo "FASTA file exists: No"
fi

time makeblastdb -dbtype "$db_type" -in "$DB_ORI_DIR/$input" -title "$title" -out "$DB_DIR/$title/$title" -parse_seqids

# Check if the blastn command executed successfully
if [ $? -ne 0 ]; then
    echo
    echo "ERROR: Failed to create BLASTdb."
    echo
    exit 1
fi
# Add new BLASTdb to list
new_db='{"db_name": "'"$title"'", "db_path": "'"$DB_DIR/$title/$title"'", "db_type": "'"$db_type"'"}'

# Append the new database information
db_list+=("$new_db")
db_list=($(echo "${db_list[@]}" | jq -s '. | sort_by(.db_name | ascii_downcase)'))

# Write the updated content back to the file
echo "${db_list[@]}" | jq '.' > "$JSON_FILE"

# Erase input file
rm -f "$DB_ORI_DIR/$input"
