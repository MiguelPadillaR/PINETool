import os.path

from .uorf_finder import *

global file_name


def get_orfs(filename, file_content, min_len):
    global file_name
    # Set the file name
    file_name = filename

    # Read all FASTA seqs and append them into a dict
    all_uorfs = get_file_seqs(file_content)
    trans_orfs_list = []
    id_list = []

    # Take a peek into FASTA dict to check for errors
    print(f'Found {int(len(all_uorfs))} sequences!')
    for id, seq in all_uorfs.items():
        id_list.append(id.split(' ')[0])
        print(f'{id}:\n{seq[0:14]}...{seq[len(seq) - 14:len(seq) - 1]}')
        print('Sequence length:', len(seq), '\n')

        # Get all translated uORFs
        uorfs = get_uorfs(seq, min_len)
        trans_uorfs = get_trans_orf(uorfs, seq)

        # Save translated uORFs sequences on files
        trans_orfs_list.append(format_trans_orfs_(trans_uorfs))
    # Save all uORFs sequences in one single file
    all_orfs = add_all_orfs(trans_orfs_list, id_list)
    return all_orfs


# Process and filter SequenceServer full report
def processing_and_filtering_report(full_report, min_identity):
    filt_file_path = filter_report(process_full_report(full_report), min_identity, True)
    # Get all hit's IDs
    hit_ids = pd.read_csv(filt_file_path, sep='\t').drop_duplicates(subset='subject_id')['subject_id'].to_list()
    return hit_ids

# EXTRACTION OF HIT'S FULL SEQUENCES WILL BE DONE SEPARATELY


# BAIUCAS_1_and_2 aux functions

# Get file basename from input file path
def get_file_name(file):
    global file_name
    file_name = os.path.basename(file.split('.')[0])

# Read al fasta sequences and build a dict
def get_file_seqs(file_content):
    seqs = {}
    id = ''
    dna = ''
    for line in file_content.split('\n'):
        if line.startswith('>'):
            if id and dna:
                seqs[id] = dna
                dna = ''
            id = line.strip()[1:]
        else:
            dna += line.strip()
    if id and dna:
        seqs[id] = dna
    return seqs


# Finds ORFs in a given sequence.
def get_uorfs(dna, min_len):
    # Get all ORFs
    uorfs = find_orf(dna, min_len)
    return uorfs


# Translate uORFs into aminoacid seqs
def get_trans_orf(uorfs, dna):
    global file_name
    # Translate to protein
    full_prt = translate_orfs(uorfs, dna)
    return full_prt


# Get all translated uORFs from one entry
def format_trans_orfs_(full_prt):
    global file_name
    content = ''
    for frame in full_prt:
        i = 1
        for seq in frame[1]:
            content += f'>ORF{frame[0]}.{i}\n'
            content += f"{seq}\n"  # Write each translated ORF to the file, assuming seq is a string
            i += 1
    return content

def add_all_orfs(orf_list, id_list):
    all_trans_entries = ''
    # Save everything in one single file
    for i in range(len(orf_list)):
        trans_entry = orf_list[i]
        id = id_list[i]
        for line in trans_entry.split("\n"):
            if line.startswith('>'):
                # Create gene id + uORF id combination
                orf_id = line.replace('\n', '')[1:]
                full_id = str('>' + id + '-' + orf_id + '\n').replace(':', '_')
                all_trans_entries += full_id
            else:
                all_trans_entries += line.strip() + '\n'
    return all_trans_entries

########### STEP 3 ###########
# Translate back to nucl and find stop codons relative position (hits vs OG sequence)

# Gather all TSV entries into one single TSV report
def process_full_report(full_report):
    global file_name
    # Get new file name
    get_file_name(full_report)
    # Set processed files destination directory
    processed_files_dir = 'data/proc_reports'
    if not os.path.exists(processed_files_dir):
        os.makedirs(processed_files_dir)
    # Process into proper TSV format
    df = process_full_tab_file(full_report)
    proc_filename = "/".join((processed_files_dir, file_name))
    # Save data into file
    df.to_csv(f'{proc_filename}-processed.tsv', sep='\t')
    return df

# Filter report by matching reading query and hit reading frames. Also uses identity % (0-100.00) for further filtering
def filter_report(report_df, min_identity=0, used_SeqServ=True):
    # 1: Extract relevant info from tab file
    # Get all entries whose query frame matches the actual query frame given and have a specific% match or more
    relev_ent = []
    if used_SeqServ:
        for index, entry in report_df.iterrows():
            id = entry['query_id']
            qs_frame = entry['query/sbjct_frames']
            pident = float(entry['%_identity'])

            # Splitting and extracting relevant parts of id and qs_frame
            id_number = int(str(id.split('.')[0][-1]))
            qs_frame_number = int(str(qs_frame.split('/')[-1]))

            # Checking conditions (frame matching and identity)
            if pident >= min_identity:
                if id_number < 4 and id_number == qs_frame_number or id_number - 7 == qs_frame_number:
                    relev_ent.append(entry)
                    print(f'Query frame:\t{id_number}\nDetected frame: {qs_frame_number + 1}\n')
        # Create DataFrame using headers and relevant entries
        processed_files_dir = 'data/proc_reports'
        proc_filename = "/".join((processed_files_dir, file_name + '-processed_filt.tsv'))
        rel_df = pd.DataFrame(relev_ent, columns=report_df.columns.values)
        rel_df.to_csv(proc_filename, sep='\t')
        res = proc_filename
    else:
        hit_ids = []
        for index, entry in report_df.iterrows():
            id = entry['sseqid']
            pident = float(entry['pident'].replace(',','.'))
            # Checking conditions (frame matching and identity)
            if pident >= min_identity and id not in hit_ids:
                hit_ids.append(id)
                relev_ent.append(entry)
        res = hit_ids
    return res