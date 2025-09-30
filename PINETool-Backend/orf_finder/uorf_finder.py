from Bio.Seq import reverse_complement, Seq
import pandas as pd


# ALGORITMO BAIUCAS: PASOS
# 1) Buscar uORFs completos (codón de inicio y codón de parada) en la región 5'-UTR
#
# 2) Traducir a aminoácidos y hacer tBLASTn contra una base de datos del proteoma
#
# 3) Convertir hits del tBLASTn en nucleótidos y calcular la posición relativa entre los codones de parada del uORF
# (encontrado en el paso 1)) y los del tBLASTn (el residuo c-terminal de los aminoácidos traducidos obtenidos en el
# paso 2)). Quedarse con los que coinciden
#
# 4)
#
# 5)
#
# 6)

########### STEP 1 ###########
# Finds ORFs in a given sequence.

# Returns a list of tuples with one str (reading direction: u/d) and two integers: the seq index of the star codon and the seq index of the stop codon
def find_orf(seq, min_orf_len):
    # Check and handle argument issues
    if min_orf_len is None:
        min_orf_len = 75
    elif min_orf_len % 3 != 0:
        min_orf_len -= min_orf_len % 3
    print('\nORF minimum sequence length:', min_orf_len, '\n')

    # Get all reading frames' start and stop codons indices
    rf = get_rf_indices(seq)

    uorf = extract_orfs(rf, min_orf_len)
    return uorf


# Returns a list of tuples with the frame, the indices for start codons found and the indices for stop codons found
def get_rf_indices(seq):
    # Define sequence and start and stop codons variables
    sequence = seq
    start = 'ATG'
    stop = ["TAG", "TAA", "TGA"]
    start_indices = []
    stop_indices = []
    rf = []
    # Iterate over the sequence for all reading frames (RF)
    for frame in range(0, 6):
        # Account for index offset and reverse complement the sequence for RFs 4-6
        offset = 0
        if frame >= 3:
            offset = len(seq) - 1
            sequence = reverse_complement(seq)
        for i in range(frame, len(sequence), 3):
            kmer = sequence[i:i + 3]
            # Check if the 3-mer is a start codon
            if kmer == start:
                start_indices.append(abs(offset - i))
            # Check if the 3-mer is a stop codon
            elif kmer in stop:
                stop_indices.append(abs(offset - i))
        # Check if lists are empty
        if len(start_indices) == 0:
            start_indices.append(len(sequence))
        if len(stop_indices) == 0:
            stop_indices.append(0)
        # Sort lists in ascending order
        start_indices.sort()
        stop_indices.sort()
        # Create ORF entry with start and stop codon indices
        rf.append((frame + 1, start_indices.copy(), stop_indices.copy()))
        # Clear lists for next RF
        start_indices.clear()
        stop_indices.clear()
    for entry in rf:
        print('FRAME:\t', entry[0])
        print('Start codon indices (first 15):\n', entry[1][0:14])
        print('Stop codon indices (first 15):\n', entry[2][0:14], '\n')

    return rf


# Extract ORFs from indices. Matches a start codon with its inmeadite next stop codon if min_orf_len is appropiate
def extract_orfs(rf, min_orf_len):
    # Get uORFs
    uorf = []
    cnt = 0
    for frame in rf:
        if isinstance(frame, int):
            continue  # Skip integers encountered during recursion
        start_indices = frame[1]
        stop_indices = frame[2]
        orf = []
        i = 0
        j = 0
        while i < len(start_indices) and j < len(stop_indices):
            start = start_indices[i]
            stop = stop_indices[j]

            if start < stop:
                # Valid ORF found
                if stop - start >= min_orf_len:
                    orf.append((start, stop))
                    cnt += 1
                    print(f'ORF{cnt} found in frame {frame[0]}: ({start}, {stop})\t len={stop - start}\n')
                i += 1
            else:
                j += 1
        uorf.append((frame[0], orf))
    return uorf


########### STEP 2 ###########
# Translate to aminos and tBLASTn

# Translate all ORFs to aminoacid sequence
def translate_orfs(orfs, seq):
    full_prt = []
    for frame in orfs:
        prt = []
        for range in frame[1]:
            # Extract subsequence from start and stop indexes
            ext_seq = seq[range[0]:range[1] + 2]
            # Translate subsequence to protein
            sequence = Seq(ext_seq)
            prt.append(str(sequence.translate()))
        full_prt.append((frame[0], prt))
    return full_prt


# TBLASTN WILL BE DONE SEPARATELY (PINETool, NCBI...)

########### STEP 3 ###########
# Translate back to nucl and find stop codons relative position (hits vs OG sequence)

# Turn commented tabulated BLAST result into regular BLAST result
def process_full_tab_file(tab_file):
    dataframe_rows = []
    headers_found = False

    with open(tab_file, 'r') as f:
        for line in f:
            # Get dataframe headers from tab file
            if not headers_found:
                if 'Fields' in line:
                    headers = line.strip().replace(', ','\t').replace('# Fields: ', '').replace(' ','_').replace('"','').split('\t')
                    headers_found = True
            elif '#' not in line:
                # Split the line by tab and append to dataframe_rows
                row_data = line.strip().split('\t')
                dataframe_rows.append(row_data)

    # Create DataFrame using headers and data rows
    df = pd.DataFrame(dataframe_rows, columns=headers)
    return df


def get_rel_pos_stop_codons(og_seq, ht_seq):
    stop = ["TAG", "TAA", "TGA"]
    og_pos = [i for i in range(0, len(og_seq), 3) if og_seq[1:1 + 3] in stop]
    ht_pos = [i for i in range(0, len(ht_seq), 3) if ht_seq[1:1 + 3] in stop]
    print(og_pos)
    print(ht_pos)


########### AUX FN ###########
# Read FASTA file and take only the sequence ont the ID
def read_seq(inputfile):
    with open(inputfile, "r") as f:
        seq = ''
        for line in f:
            if ">" not in line:
                seq += line.strip().upper()
    return seq
