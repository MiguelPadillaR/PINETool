#!/bin/bash

main_dir="PINETool_picasso"
echo "Main directory is \$main_dir"
mkdir -p "\$main_dir"
mv -f "scripts" "\$main_dir"

# Define directory for database JSON file
directory="\$main_dir/data/dbs"
mkdir -p "\$directory"

# Define the content of the db_list.json file
echo "\$(pwd)"
if [[ \$(pwd) == *"cvi_114_uma"* ]]; then
    echo "User \$USER identified as a BIO-114 research group successfully."
    json_content='[
    {
            "db_name": "Pinus_p-long",
            "db_path": "/mnt/home/users/cvi_114_uma/mleonardo/PINASTER_BLASTDB/Pinus_p-long/Pinus_p-long",
            "db_type": "nucl"
    },
    {
            "db_name": "Pinus_p-short",
            "db_path": "/mnt/home/users/cvi_114_uma/mleonardo/PINASTER_BLASTDB/Pinus_p-long/Pinus_p-short",
            "db_type": "nucl"
    }
    ]'
else
    json_content='[]'
fi

# Create the db_list.json file
echo "\$json_content" > "\$directory/db_list.json"
echo "db_list.json created in \$directory"
