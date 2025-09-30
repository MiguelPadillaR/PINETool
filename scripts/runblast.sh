#!/bin/bash

set -e  # Exit on error

# EXAMPLE: sh path/to/runblast.sh blastn Pinus_p contig_1_frag.fasta 10 11

if [ "$#" -ne 6 ]; then
    echo "USAGE: $0 <blast_command> <blast_task> <db_name> <query> <evalue> <word_size>"
    exit 1
fi

module load blast_plus/2.15.0+

curr_dir=$(pwd)
blast_command="$1"
blast_task="$2"
db_name="$3"
query="$4"
evalue="$5"
word_size="$6"

# Check if evalue and word_size are 10 and 11 respectively
default_e=true
default_ws=true

if [ "$evalue" != "10" ]; then
    default_e=false
fi

if [ "$word_size" != "11" ]; then
    default_ws=false
fi

BLAST_DIR="data/fastaBlastFiles"
RES_DIR="data/BLAST_results"
JSON_FILE="data/dbs/db_list.json"

[ -d "$BLAST_DIR" ] || mkdir -p "$BLAST_DIR"
[ -d "$RES_DIR" ] || mkdir -p "$RES_DIR"

# Get db path from db name:
# Read the content of the JSON file and extract database names
database_names=($(jq -r '.[].db_name' "$JSON_FILE"))
database_paths=($(jq -r '.[].db_path' "$JSON_FILE"))

# Check if db_name is in the database_names array
found=false
for ((i=0; i<${#database_names[@]}; i++)); do
    if [[ "${database_names[i]}" == "$db_name" ]]; then
        found=true
        index=$i
        break
    fi
done

if $found; then
    # Get the corresponding db_path
    db_path="${database_paths[index]}"
    echo "Database $db_name found at index $index. db_path: $db_path"
else
    echo "Database $db_name not found in the JSON file."
    exit 1
fi

# Create output file names for tabulated data and alignment info
# Get the filename without extension
filename=$(basename -- "$query")
filenameWithoutExtension="${filename%.*}"

# Remove unwanted characters (e.g., spaces and tabulations) from the filename
cleanedFilename="${filenameWithoutExtension// /_}"
cleanedFilename="${cleanedFilename//	/_}"

# Get date and time
datetime=$(date +"%Y-%m-%d_%H-%M-%S")

# Get tabulated output name
out_tab="${datetime}_${cleanedFilename}_tab_hits.tsv"

#Get alignment info output name
out_ali="${datetime}_${cleanedFilename}_ali_info.txt"

# Launch BLAST search
echo "Query file: $BLAST_DIR/$query"
if [ -f "$BLAST_DIR/$query" ]; then
    echo "FASTA file exists: Yes"
else
    echo "FASTA file exists: No"
fi


# Execute BLAST commands 
# Base alignment command
blast_command_tab="$blast_command -db \"$db_path\" -query \"$BLAST_DIR/$query\" -out \"$RES_DIR/raw_$out_tab\" -outfmt 6"

echo "Launching $blast_command search for $query file in $db_name database."
echo
echo "Getting tabulated hits..."
echo
# Add evalue if default_e is false
if [[ "$default_e" = false ]]; then
    blast_command_tab="$blast_command_tab -evalue \"$evalue\""
fi

# Add word_size if default_ws is false
if [[ "$default_ws" = false ]]; then
    blast_command_tab="$blast_command_tab -word_size \"$word_size\""
fi

# Add BLAST task if not default
if [[ "$blast_task" != 'megablast' || "$blast_task" != 'blastp' || "$blast_task" != 'blastx' || "$blast_task" != 'tblastn' ]]; then
    blast_command_tab="$blast_command_tab -task \"$blast_task\""
fi


# Execute the final tab command
echo Tab command: "$blast_command_tab"
time eval $blast_command_tab
echo

echo 'Getting alignment info...'
echo
# Base alignment command
blast_command_ali="$blast_command -db \"$db_path\" -query \"$BLAST_DIR/$query\" -out \"$RES_DIR/$out_ali\" -outfmt 0"

# Add evalue if default_e is false
if [[ "$default_e" = false ]]; then
    blast_command_ali="$blast_command_ali -evalue \"$evalue\""
fi

# Add word_size if default_ws is false
if [[ "$default_ws" = false ]]; then
    blast_command_ali="$blast_command_ali -word_size \"$word_size\""
fi

# Add BLAST task if not default
if [[ "$blast_task" != 'megablast' || "$blast_task" != 'blastp' || "$blast_task" != 'blastx' || "$blast_task" != 'tblastn' ]]; then
    blast_command_ali="$blast_command_ali -task \"$blast_task\""
fi


# Execute the final ali command
echo Ali command: "$blast_command_ali"
time eval $blast_command_ali
echo

# Check if the blastn command executed successfully
if [ $? -ne 0 ]; then
    echo
    echo "ERROR: Failed to launch BLAST search."
    echo
    rm "$BLAST_DIR/$query"
    rm "$RES_DIR/$out_tab"
    rm "$RES_DIR/$out_ali"
    exit 1
else
    # Add headers and the new column name to the beginning of the output file
    echo -e "blastdb\tqseqid\tsseqid\tpident\tlength\tmismatch\tgapopen\tqstart\tqend\tsstart\tsend\tevalue\tbitscore" > "$RES_DIR/$out_tab"
    # Add the constant value 'db' to the beginning of each line
    awk -v db="$db_name" '{print db "\t" $0}' < "$RES_DIR/raw_$out_tab" >> "$RES_DIR/$out_tab"

    
    rm "$RES_DIR/raw_$out_tab"
    rm "$BLAST_DIR/$query"
    
    echo "BLAST finished successfully! Results are stored in:"
    echo "$out_tab"
    echo "$out_ali"
fi