#!/bin/bash

## EXAMPLE: sh path/to/remove_database.sh db1 db2 db3

# Check if at least one argument is provided
if [ "$#" -lt 1 ]; then
    echo
    echo "USAGE:"
    echo "$0 <db_name1> [<db_name2> ...]"
    echo
    exit 1
fi

# Set constants
JSON_FILE="data/dbs/db_list.json"

# Loop through all database names passed as arguments
for db_name in "$@"; do
    # Check if db name exists in json file
    database_names=($(jq -r '.[].db_name' "$JSON_FILE"))
    shopt -s nocasematch # ignore casing
    if [[ ! " ${database_names[@]} " =~ " $db_name " ]]; then
        echo "Database name '$db_name' does not exist in the list."
        continue
    fi
    shopt -u nocasematch # reactivate casing detection
    
    # Use jq to find the entry with the specified db_name and get the db_path
    db_path=$(jq --arg db_name "$db_name" '.[] | select(.db_name == $db_name).db_path' "$JSON_FILE")

    # Remove any trailing portion and strip quotations 
    db_path_to_delete=$(echo "$db_path" | sed 's|/[^/]*$||;s|"||g')

    # Check if the database entry was found
    if [ -n "$db_path_to_delete" ]; then
    
        # Delete the folder
        rm -r "$db_path_to_delete"
    
        # Delete the entry from the JSON file
        if [ -f "$JSON_FILE" ]; then
            jq --arg db_name "$db_name" 'del(.[] | select(.db_name == $db_name))' "$JSON_FILE" > temp_file.json 
            mv temp_file.json "$JSON_FILE"
            rm -f temp_file.json
        else
            echo
            echo "Error: $JSON_FILE does not exist or is not a regular file."
            echo
            exit 1
        fi

        echo "Successfully deleted '$db_name' from the database list."
    else
        echo "Database name '$db_name' not found!"
    fi
done
