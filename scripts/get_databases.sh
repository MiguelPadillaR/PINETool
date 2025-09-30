#!/bin/bash

## EXAMPLE: sh path/to/get_databases.sh True

if [ "$#" -ne 1 ]; then
    echo "USAGE: $0 <is_bio114_user> (True/False)"
    exit 1
fi

# Set constants
JSON_FILE="data/dbs/db_list.json"
is_bio114_user=$1

# Assert if the user is a BIO-114 user
if [[ "$is_bio114_user" == "False" ]]; then
    # Read the JSON file and filter out sensitive DBs. Overwrite with updated info
    jq 'map(select(.db_path | contains("PINASTER_BLASTDB") | not))' "$JSON_FILE" > tmp.json && mv tmp.json "$JSON_FILE"
fi

# Read the JSON file and store its contents in a variable
db_list=$(cat "$JSON_FILE")

echo "$db_list"