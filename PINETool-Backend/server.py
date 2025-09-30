import subprocess
from collections import deque, Counter

from flask import Flask, jsonify, request, json
from flask_cors import CORS
from werkzeug.datastructures import FileStorage
from uuid import uuid4
import datetime

from ssh_connection import *
from ssh_workspace import *
from orf_finder.finder_functions import *

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "http://localhost:4200"}})

################ GLOBAL VARIABLES ################
# User variables
username = ssh_workspace.username
password = ssh_workspace.password
is_bio114_user = False

# Remote variables
history_remote = deque(maxlen=10)  # Stores the BLAST tabulated hits an alignment info in a history list (max 20)

# Local variables
error = ''
history_blast_dir = '/'.join((os.getcwd(), 'BLAST_results', ssh_workspace.username)).replace('\\', '/')
history_local = deque(maxlen=10)  # Stores the BLAST tabulated hits an alignment info in a history list (max 20)
blast_ali = ''  # Stores most recent/current BLAST alignment info file path
blast_tab = ''  # Stores most recent/current BLAST tabulated hits file path
blastdb_local_origin_files_dir = os.path.normpath(
    os.path.join(os.getcwd(), 'fastaDbFiles'))  # directory for BLASTdb origin FASTA  files in server
blast_local_query_files_dir = os.path.normpath(
    os.path.join(os.getcwd(), 'fastaBlastFiles'))  # directory for BLAST query FASTA  files in remote server


##################################################

############### HISTORY FUNCTIONS ################
# Get local history from remote history
def get_picasso_history():
    global blast_ali, blast_tab, history_blast_dir, history_local, history_remote

    # Reset local history
    history_local.clear()

    # Create an SSH client
    client = paramiko.SSHClient()

    # Automatically add the server's host key (this is insecure and should be avoided in production)
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())

    try:
        # Connect to the SSH Picasso server
        client.connect(hostname, username=username, password=password)

        # Use Bash commands to check for directory existence and type
        check_directory_command = f'[ -d "{ssh_workspace.history_remote_dir}" ] && echo "Directory exists" || echo "Directory does not exist"'
        stdin, stdout, stderr = client.exec_command(check_directory_command)

        # Check the result
        result = stdout.read().decode().strip()
        if result == "Directory exists":
            # Get all files from remote directory
            files = get_remote_files()
            # Add files to history
            get_remote_history(files)
            # Create history folder if needed
            if not os.path.exists(history_blast_dir):
                # If it doesn't exist, create the directory and its parents
                os.makedirs(history_blast_dir)
            # Download files from remote history to local history
            download_folder(files, history_blast_dir)
            # Get all files into local history:
            for i in range(0, len(files), 2):
                if 'tab_hits' in files[i]:
                    tab = files[i]
                    ali = files[i + 1]
                else:
                    tab = files[i + 1]
                    ali = files[i]
                tab_file = '/'.join((history_blast_dir, os.path.basename(tab)))
                ali_file = '/'.join((history_blast_dir, os.path.basename(ali)))
                if len(history_local) == 10:
                    # Remove files from local system
                    os.remove(history_local[-1][1])
                    os.remove(history_local[-1][2])
                    # Remove last entry from local history
                    history_local.pop()
                elif len(history_local) == 0:
                    # Create tuple for each file pair and append to local history
                    history_local.append((history_remote[int(i / 2)][0], tab_file, ali_file))

                else:
                    # Create tuple for each file pair and append to local history
                    history_local.insert(0, (history_remote[int(i / 2)][0], tab_file, ali_file))

            if len(history_local) > 0:
                # Get most recent BLAST files
                if 'tab_hits' in list(history_local)[0][1]:
                    blast_tab = list(history_local)[0][1]
                    blast_ali = list(history_local)[0][2]
                else:
                    blast_tab = list(history_local)[0][2]
                    blast_ali = list(history_local)[0][1]

                print("Tab is 1?: ", str(blast_tab).find('tab_hits') != -1)
                print("History's first 2:\n", list(history_local)[0][1], "\n", list(history_local)[0][2])

        print("History Length: ", len(history_local))

    except Exception as e:
        print(f"An error occurred: {e}")

    finally:
        # Close the SSH connection
        client.close()


# Get list of remote files path
def get_remote_files():
    # Use Bash commands to get a list of files in the directory
    list_files_command = f'ls -l "{ssh_workspace.history_remote_dir}"'
    out, err, return_code = ssh_picasso_connect_and_execute(list_files_command)
    # Remove dir length element
    dir_list = out.split('\n')
    dir_list.remove(dir_list[0])
    # Get all file names from command output
    files = []
    for el in dir_list:
        # Check if the split list is not empty. Also prevents from raw file to get mixed into the history
        if el.strip():
            if 'raw' in el.split()[-1]:
                # Removing raw files from remote server
                remove_command = f'rm {"/".join((ssh_workspace.history_remote_dir, el.split()[-1]))}'
                full_command = f"cd PINETool_picasso/ && {remove_command}"
                ssh_picasso_connect_and_execute(full_command)
                continue
            files.append('/'.join((ssh_workspace.history_remote_dir, el.split()[-1])))

    # Clean extra files (files.len<=20)
    while len(files) > 20:
        # Remove files fom remote directory
        remove_command = f'rm {files[0]} && rm {files[1]}'
        full_command = f"cd PINETool_picasso/ && {remove_command}"
        # Run the command and capture its output
        out, err, return_code = ssh_picasso_connect_and_execute(full_command)
        # Remove files from files variable
        if return_code == 0:
            files.pop(0)
            files.pop(0)
    return files


# Initialize remote history
def get_remote_history(files):
    global history_remote
    history_remote = deque(maxlen=10)
    # Ensure there is a pair of files
    i = 0
    while i + 1 < len(files):
        # Get files
        ali_file = files[i]
        tab_file = files[i + 1]
        print("Tab is 1: ", tab_file)

        # Get files path and name
        tab_file_path = '/'.join((ssh_workspace.history_remote_dir, os.path.basename(tab_file)))
        ali_file_path = '/'.join((ssh_workspace.history_remote_dir, os.path.basename(ali_file)))
        file_name = os.path.basename(tab_file)
        print('File name before:', file_name)

        # Remove unnecessary characters
        file_name = file_name[20:-13]
        print('File name after:', file_name)
        # Create tuples
        file_tuple = (file_name, tab_file_path, ali_file_path)
        history_remote.append(file_tuple)
        # Remove extra files from history
        if len(history_remote) > 10:
            clean_remote_history()
        # Move onto next pair of files
        i += 2


# Remove extra files from remote history
def clean_remote_history():
    global history_remote
    # Removing remote server files
    remove_command = f'rm {history_remote[-1][1]} && rm {history_remote[-1][2]}'
    full_command = f"cd PINETool_picasso/ && {remove_command}"
    # Run the command and capture its output
    out, err, return_code = ssh_picasso_connect_and_execute(full_command)
    print('Out:', out)
    print('Err:', err)
    print(return_code)
    if return_code == 0:
        # Remove from remote history variable
        history_remote.remove(history_remote[-1][1])
        history_remote.remove(history_remote[-1][2])
        print("Removing ", history_remote[-1][1], "\nRemoving ", history_remote[-1][2])
    else:
        print('Error:', err)


# Transfer files from remote history to local history
def download_remote_history():
    global history_blast_dir
    try:
        # Downloading files from remote server to local server
        for remote_file_path in history_remote:
            # Check tan and ali file
            if 'tab_hits' in remote_file_path[1]:
                remote_tab_file = remote_file_path[1]
                remote_ali_file = remote_file_path[2]
            else:
                remote_tab_file = remote_file_path[2]
                remote_ali_file = remote_file_path[1]
            # Download tab and ali file
            tab_file = '/'.join((history_blast_dir, os.path.basename(remote_tab_file)))
            ali_file = '/'.join((history_blast_dir, os.path.basename(remote_ali_file)))
            # Check if file exists already. If not, download it
            download_picasso_file(remote_tab_file, tab_file)
            download_picasso_file(remote_ali_file, ali_file)

            # Check history length and remove extra files
            if len(history_local) < 10:
                # Create tuple for each file pair and append to local history
                history_local.insert(0, (remote_file_path[0], tab_file, ali_file))
            else:
                os.remove(history_local[-1][1])
                os.remove(history_local[-1][2])
                history_local.pop()
    except Exception as e:
        print(f"An error occurred: {e}")


###################################################

# First endpoint
@app.route('/hello-world', methods=['GET'])
def hello_world():
    try:
        # Execute the command and capture its output
        result = subprocess.run(["echo", "Hello world!"], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)

        # Send the output back as a JSON response
        return jsonify(result.stdout)
    except Exception as e:
        return jsonify({'error': str(e)})


################# LOGIN FUNCTIONS #################

# Check SSH credentials and login to the SSH session
import paramiko
from paramiko.ssh_exception import AuthenticationException, SSHException, NoValidConnectionsError


# Check SSH credentials and login to the SSH session
def is_valid_ssh_credentials(usr, pwd):
    global is_bio114_user
    try:
        # Attempt to log in to the SSH session
        ssh = paramiko.SSHClient()
        ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())

        # Connect to SSH server
        ssh.connect(hostname, username=usr, password=pwd)

        # Close the SSH connection as the authentication was successful
        ssh.close()

        # Update SSH credentials
        global username, password
        ssh_workspace.update_credentials(new_user=usr, new_password=pwd)
        username = ssh_workspace.username
        password = ssh_workspace.password

        # Check if user is part of BIO-114 group
        full_command = f'path=$(pwd) && echo $path'
        print(full_command)
        # Run the command and capture its output
        out, err, return_code = ssh_picasso_connect_and_execute(full_command)

        # Check if the command was successful (return code 0)
        print("Checking if user is part of the BIO-114 group...")
        print('Return code:', return_code)
        print('OUT:', out)
        print('ERR:', err)

        if return_code == 0 and "cvi_114_uma" in out:
            is_bio114_user = True
        # Return True if the login was successful
        return (True, '')

    except AuthenticationException:
        # Handle authentication failure
        msg = f"Authentication failed for user {usr}. Check credentials and try again"
        print(msg)
        return (False, msg)

    except NoValidConnectionsError as e:
        # Handle specific NoValidConnectionsError
        print(f"NoValidConnectionsError: {e}")
        msg = 'Too many failed login attempts. Please try again later (10-15 mins).'
        print(msg)
        # Return a custom error message that can be used for frontend notification
        return (False, msg)

    except SSHException as e:
        # Handle other SSH exceptions
        msg = f"SSH Exception: {e}"
        print(msg)
        return (False, msg)


# Backend authentication route
@app.route('/verify-login', methods=['POST'])
def login():
    global history_blast_dir
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')
    try:
        is_valid = is_valid_ssh_credentials(username, password)
        print('Success?:', is_valid[0])

        if is_valid[0]:
            # Reset local history
            history_local.clear()
            # Remove BLAST results folder
            history_blast_dir = '/'.join((os.getcwd(), 'BLAST_results', ssh_workspace.username)).replace('\\', '/')
            if os.path.exists(history_blast_dir):
                os.system(f'rm -r {history_blast_dir}')

            # Generate a response with a success flag and additional data if needed
            response = {'success': True, 'message': 'Authentication successful', 'authToken': str(uuid4())}

            # Include the SSH session object or any other necessary data in the response
            # This data can be used later for managing the SSH session for the user
            print('USER:', ssh_workspace.username, '\nPWD:', password[0])
            print('Successful login!')
            # Initialize history variables
            get_picasso_history()
            print("History's length:", len(history_local))

            return jsonify(response)

        else:
            # Banned from too many unsuccessful login attempts in a row
            return jsonify(
                {'success': False, 'message': is_valid_ssh_credentials(username, password)[1], 'authToken': ''})

    except Exception as e:
        print(f'Error: {e}')
        return jsonify({'success': False, 'message': f'LOCAL SERVER LOG: Unable to connect to remote server.\n\n'
                                                     f'Multiple login attempts in a short period of time result in a temporary ban. '
                                                     f'Try again later (if you are working from an UMA network, 15 mins. aprox.).\n\n'
                                                     f'If that is not the case, verify your internet connection and try again.\n\n'
                                                     f'REMOTE SERVER LOG:\n{str(e)}'})


@app.route('/get-username', methods=['GET'])
def get_username():
    print(ssh_workspace.username)
    return jsonify({'username': ssh_workspace.username})


###################################################

############### BLASTDB MANAGEMENT ################
# Creates BLASTdb from frontend parameters
@app.route('/create-blastdb', methods=['POST'])
def create_blastdb():
    global hostname, username, password

    try:
        # Get initial time
        init_time = time.time()

        # Parse JSON data from the POST request
        data = json.loads(request.data)

        # Extracting values from POST request
        db_type = data['db_type']
        input_fasta_file = data['fasta_file_name']
        database_dir = '/'.join((ssh_workspace.picasso_path, "dbs"))
        output_db_name = data['output_db_name']
        db_folder = '/'.join((database_dir, output_db_name, output_db_name))

        # Define makeblastdb command
        makeblastdb_command = f'sh scripts/makeblastdb.sh {input_fasta_file} {db_type} {output_db_name}'
        full_command = f"cd PINETool_picasso/ && {makeblastdb_command}"

        # Run the command and capture its output
        out, err, return_code = ssh_picasso_connect_and_execute(full_command)

        # Check if the command was successful (return code 0)
        print('Return code:', return_code)
        print('OUT:', out)
        print('ERR:', err)

        if return_code == 0:
            # Get total duration
            dur = time.time() - init_time
            # Send the output back as a JSON response
            res = f'Process completed!\nServer time: {int(dur / 60)}m {round(dur % 60, 2)}s\n' + out
        else:
            # Command failed, send the error message as a JSON response
            res = f'An error occurred : {err}'
            print(jsonify({'error': res}))
        print(res)
        return jsonify({'output': res, 'out': out, 'err': err, 'return_code': return_code})
    except Exception as e:
        print(f'Error: {e}')
        return jsonify({'error': str(e)})
    finally:
        # Delete FASTA server copy to release memory space
        if os.path.exists(input_fasta_file):
            os.remove(input_fasta_file)
            os.removedirs(db_folder)


# Lists all stored databases in server
@app.route('/get-databases', methods=['GET'])
def get_databases():
    global is_bio114_user
    try:
        # Define get_databases command
        get_databases_command = f'dos2unix scripts/get_databases.sh && sh scripts/get_databases.sh {is_bio114_user}'
        full_command = f"cd PINETool_picasso/ && {get_databases_command}"

        # Run the command and capture its output
        out, err, return_code = ssh_picasso_connect_and_execute(full_command)

        # Read the database list from the JSON file
        db_list = json.loads(out.strip())
        # Reserve sensitive DBs from non-BIO-114 users
        if is_bio114_user is False:
            db_list = [db for db in db_list if 'PINASTER_BLASTDB' not in db.get('db_path')]
        print(full_command)
        print(len(db_list))

        # Extract the database names from the list
        dbs = [db for db in db_list]

        return jsonify({'databases': dbs})
    except Exception as e:
        print('Remote server error log:\t:' + str(err))
        print('Local server error log:\t' + str(e))
        return jsonify(
            {'error': str('Remote server log:\t:' + str(err) + '\nLocal server log:\t' + str(e))})


# Returns BLASTdb generation info on selected database
@app.route('/get-database-info', methods=['POST'])
def get_database_info():
    try:
        # Parse JSON data from the POST request
        data = json.loads(request.data)
        selected_database_path = data['selected_database_path']

        # Define get_databases command
        get_databases_command = f'module load blast_plus/2.15.0+ && blastdbcmd -db {selected_database_path} -info'
        full_command = f"cd PINETool_picasso/ && {get_databases_command}"

        # Run the command and capture its output
        out, err, return_code = ssh_picasso_connect_and_execute(full_command)

        # Check if the command was successful (return code 0)
        print(return_code)
        if return_code == 0:
            # Command succeeded, send the output back as a JSON response
            print(jsonify({'output': out}))
            return jsonify({'output': out})
        else:
            # Command failed, send the error message as a JSON response
            print(jsonify({'error': err}))
            return jsonify({'output': err})
    except Exception as e:
        print('Error:', e)
        return jsonify({'error': str(e)})


@app.route('/delete-blastdb', methods=['POST'])
def delete_blastdb():
    db_name = json.loads(request.data)['db_name']
    if db_name == 'Pinus_p-long' or json.loads(request.data)['db_name'] == 'Pinus_p-short':
        e = f'ERROR: {db_name} is a default database and cannot be deleted.'
        return jsonify({'error': str(e)})
    try:
        # Get BLASTdb name from the POST request
        data = json.loads(request.data)
        db_name = data['db_name']
        # Define get_databases command
        remove_database_command = f'dos2unix scripts/remove_database.sh && sh scripts/remove_database.sh {db_name}'
        full_command = f"cd PINETool_picasso/ && {remove_database_command}"

        # Run the command and capture its output
        out, err, return_code = ssh_picasso_connect_and_execute(full_command)

        if return_code == 0:
            print(out)
            return jsonify({'output': out})
        else:
            print(err)
            return jsonify({'error': err})

    except Exception as e:
        print('Error:', e)
        return jsonify({'error': str(e)})


###################################################

################## BLAST SEARCH ###################
# Performs a BLAST query
@app.route('/run-blast', methods=['POST'])
def run_blast():
    query = ''
    try:
        # Get initial time
        init_time = time.time()

        # Parse JSON data from the POST request
        blast_type = request.json.get('blast_type')
        blast_task = request.json.get('blast_task')
        query_sequence = request.json.get("query_sequence")
        database_dir = request.json.get('database_dir')
        evalue = str(request.json.get('evalue'))
        word_size = str(request.json.get('word_size'))
        add_extraction = bool(request.json.get('add_extraction'))
        ext_range = int(request.json.get('ext_range')) if request.json.get('ext_range') is not None else None
        ext_entries = int(request.json.get('ext_entries'))

        # Create output folder
        output_folder = os.path.normpath(os.path.join(os.getcwd(), "BLAST_results"))

        app.config['UPLOAD_FOLDER'] = output_folder

        # Create the output directory if it doesn't exist
        os.makedirs(output_folder, exist_ok=True)
        # Creates file from query sequence if there's no FASTA file uploaded.
        query = request.json.get('query_file')
        if request.json.get('query_file') is None:
            # Checks temporary files folder. Creates one if there isn't
            temp_folder = os.path.normpath(os.path.join(os.getcwd(), "temp_files")).replace('\\', '/')
            if not os.path.exists(temp_folder):
                os.makedirs(temp_folder)

            # Initialize a list to store individual sequences
            sequences = []

            # Check if the input sequence starts with a FASTA ID
            if query_sequence.startswith('>'):
                # Use ID as file name and clean conflictive characters
                temp_file_name = query_sequence.split('\n', 1)[0][1:].replace(' ', '_')
                temp_file_name.replace('()', '-')
                temp_file_names = set()
                current_sequence = ""
                for line in query_sequence.split('\n'):
                    if line.startswith('>'):
                        # Handle a new sequence
                        if current_sequence:
                            sequences.append((temp_file_name, current_sequence))
                        temp_file_names.add(temp_file_name)
                        current_sequence = ""
                    else:
                        current_sequence += line.strip()
                # Handle the last sequence
                if current_sequence:
                    sequences.append((temp_file_name, current_sequence))
            else:
                # If it doesn't have a FASTA ID, set a generic one
                query_sequence = '>query_sequence\n' + query_sequence
                temp_file_name = 'query_sequence'

            # Create temp file
            temp_file_path = '/'.join((temp_folder, temp_file_name + ".fasta"))
            print('TEMP_PATH:', temp_file_path)
            # Store the query sequence in temp file
            with open(temp_file_path, 'w') as temp_file:
                temp_file.write(query_sequence)

            # Create a FileStorage object from the temp file path
            with open(temp_file_path, 'rb') as temp_file:
                file = FileStorage(stream=temp_file, filename=temp_file_name + ".fasta")
                query = file.filename
                # Upload temp file to remote server
                remote_file_path = '/'.join((ssh_workspace.blast_remote_query_files_dir, temp_file_name + ".fasta"))
                print('remote_file_path:', remote_file_path)
                upload_picasso_file(file, remote_file_path)

            # Delete temp file to release memory space
            os.remove(temp_file_path)
        else:
            # Get FASTA file as query
            query = request.json.get('query_file')
        print('Query: ', query)
        # Define the command
        blast_command = f'dos2unix scripts/runblast.sh && sh scripts/runblast.sh {blast_type} {blast_task} {os.path.basename(database_dir)} {os.path.basename(query)} {float(evalue)} {int(word_size)}'
        full_command = f"cd PINETool_picasso/ && {blast_command}"

        # Run the command and capture its output
        out, err, return_code = ssh_picasso_connect_and_execute(full_command)
        print('OUT:', out)
        print('ERR:', err)
        print(return_code)

        # Check if the command was successful (return code 0)
        if return_code == 0:
            # Delete FASTA server copy / query temp file to release memory space
            if os.path.exists(query):
                os.remove(query)
            # Get files from remote directory
            files = get_remote_files()
            # Check history's size and remove old BLAST results
            if len(history_local) >= 10:
                os.remove(history_local[-1][1])
                os.remove(history_local[-1][2])
                history_local.pop()
            # Update remote history
            get_remote_history(files)
            # Update local history
            # Check tan and ali file
            if 'tab_hits' in history_remote[-1][1]:
                remote_tab_file = history_remote[-1][1]
                remote_ali_file = history_remote[-1][2]
            else:
                remote_tab_file = history_remote[-1][2]
                remote_ali_file = history_remote[-1][1]
            # Download tab and ali file
            tab_file = '/'.join((history_blast_dir, os.path.basename(remote_tab_file)))
            ali_file = '/'.join((history_blast_dir, os.path.basename(remote_ali_file)))
            file_name = os.path.basename(tab_file)[20:-13]
            print('Adding', file_name, 'BLAST search to results...')
            history_local.insert(0, (file_name, tab_file, ali_file))
            print("History's last 2:\n", list(history_local)[-1][1], "\n", list(history_local)[-1][2])

            # Download new files
            download_picasso_file(remote_tab_file, tab_file)
            download_picasso_file(remote_ali_file, ali_file)

            # Get total duration
            dur = time.time() - init_time
            # Send the output back as a JSON response
            res = (
                    f'Process completed! Check results in Results tab.\nServer time: {int(dur / 60)}m {round(dur % 60, 2)}s' +
                    f'\n\nREMOTE SERVER LOG:\nBLAST query submitted successfully.\n' +
                    out)

            print("Adding extractions?", add_extraction)
            extraction_success = False
            extraction_output = None
            extraction_filename = None

            if add_extraction:
                extraction_success, extraction_output, extraction_filename = auto_extract(ext_entries, ext_range)
                print("\nExtraction success?\n", extraction_success)
                print("\nExtraction output\n", extraction_output)

            result = jsonify({
                'output': res,
                'extractionSuccess': extraction_success,
                'extractionOutput': extraction_output,
                'extractionFilename': extraction_filename
            })
            print(result)
            return result
        else:
            # Delete redundant empty files to release memory space
            if os.path.exists(query):
                os.remove(query)
            # Get total duration
            dur = time.time() - init_time
            # Command failed, send the error message as a JSON response
            res = (f'Error!\nServer time: {int(dur / 60)}m {round(dur % 60, 2)}s\n\nREMOTE SERVER LOG:\n' +
                   out + err)
            print(jsonify({'error': res}))
            return jsonify({'output': res})
    except Exception as e:
        # Delete redundant empty files to release memory space
        if query != '' and os.path.exists(query):
            os.remove(query)
        print('An error occurred while performing BLAST search!', e)
        return jsonify({'error': str(e)})


# Perform an automatic extraction over the specified entries on the last BLAST search
def auto_extract(ext_entries, ext_range):
    global history_local
    # Get last BLAST search results
    hits = pd.read_csv(history_local[0][1], delimiter='\t')
    # Check range does not exceed df size
    ext_entries = ext_entries if len(hits) > ext_entries else len(hits)
    # Get entries
    entries = hits.iloc[:ext_entries]
    print("Entries to extract from:\n\n", entries)
    # Get remote db path
    db_name = entries.iloc[0]["blastdb"]
    print(db_name)
    if db_name in ["Pinus_p-short", "Pinus_p-long"]:
        blastdb_path = "/".join(['../PINASTER_BLASTDB/', db_name, db_name])
    else:
        blastdb_path = "/".join(['./data/dbs', db_name, db_name])

    print("BLAST db:\n", blastdb_path)

    # Format extraction entries
    batch_extraction_entries = process_blast_entries(entries, blastdb_path, ext_range)
    print("\nExt entries:\n", batch_extraction_entries + "\n\n")
    formatted_extraction_entries = read_batch_extraction(batch_extraction_entries)

    # Perform extraction
    cmd, out_file = perform_extraction(formatted_extraction_entries, blastdb_path)
    # Trim extra characters
    extraction_command = cmd[0:-4]
    # Prepare command
    full_command = f"cd PINETool_picasso/ && {extraction_command}"
    # Run the command and capture its output
    out, err, return_code = ssh_picasso_connect_and_execute(full_command)
    print('Out:', out)
    print('Err:', err)
    print(return_code)
    return return_code == 0, out, out_file


def process_blast_entries(df_entries: pd.DataFrame, blastdb_path: str, ext_range: int):
    result = ""

    # 1) Get all unique values for 'qseqid' in order of appearance
    unique_qseqids = df_entries['qseqid'].tolist()
    unique_qseqids = list(dict.fromkeys(unique_qseqids))  # Preserve order while getting unique values
    print("\n\nunique_qseqids\n", str(unique_qseqids) + "\n\n")
    for qseqid in unique_qseqids:
        # 2) Filter rows by 'qseqid' and get the most repeated 'sseqid'
        subset = df_entries[df_entries['qseqid'] == qseqid]
        most_common_sseqid = Counter(subset['sseqid']).most_common(1)[0][0]  # Most repeated sseqid

        # Keep only rows with this sseqid
        subset = subset[subset['sseqid'] == most_common_sseqid]

        # 3) Find extreme values of 'qstart', 'qend', 'sstart', and 'send'
        # TODO:
        #  use ext_range as an approximation of the expected extraction's length.For example, if researcher knows its
        #  sequences are about 3000 bps  long, they could input that in the ext_range field and Backend would take it
        #  into account. Maybe use it to check separation between sseqid indexes.
        # TODO:
        #  Make ext_range accept a string value that indicates it won't be used for extraction, hence maybe researchers
        #  don't want/can't use the value like aforementioned for any reason.
        new_start = min(subset['qstart'].min(), subset['sstart'].min())
        new_end = max(subset['qend'].max(), subset['send'].max())

        # 4) Add 'ext_range'
        new_start = max(1, new_start - ext_range)  # Ensure start doesn't go below 1
        new_end = new_end + ext_range

        # 5) Format line: "blastdb_path,sseqid,new_start,new_end"
        line = ",".join([blastdb_path, most_common_sseqid, str(new_start), str(new_end)])
        result += line + "\n"

    return result


def read_batch_extraction(file_content: str):
    lines = file_content.split('\n')
    entries = []

    for line in lines:
        trimmed_line = line.strip()
        # Skip blank lines and comments starting with '#'
        if not trimmed_line or trimmed_line.startswith('#'):
            continue

        # Get parameters from line
        params = trimmed_line.split(',')
        if len(params) >= 2:
            blastdb_path, id = params[:2]
            range_from = int(params[2]) if len(params) > 2 and params[2] else -1
            range_to = int(params[3]) if len(params) > 3 and params[3] else -1
            entry = {
                'blastdb_path': blastdb_path,
                'id': id,
                'rangeFrom': range_from,
                'rangeTo': range_to
            }
            entries.append(entry)

    return entries


@app.route('/get-results', methods=['GET'])
def get_results():
    # Check if history is empty
    if len(history_local) == 0:
        res = jsonify({
            'message': "No BLAST searches performed yet.",
            'recent_tab_file': '',
            'recent_ali_file': '',
            'history': []})
        print(res)
    else:
        if 'tab_hits' in list(history_local)[0][1]:
            tab_file = list(history_local)[0][1]
            ali_file = list(history_local)[0][2]
        else:
            tab_file = list(history_local)[0][2]
            ali_file = list(history_local)[0][1]
        print("Tab is: ", tab_file)
        print("Ali is: ", ali_file)
        res = jsonify({
            'message': f'Loading complete. Top {len(history_local)} recent files uploaded to history',
            'recent_tab_file': tab_file,
            'recent_ali_file': ali_file,
            'history': list(history_local)})
        print(res)
    return res


# Uploads BLASTdb FASTA file from frontend to server
@app.route('/upload-db-file', methods=['POST'])
def upload_db_file():
    global blastdb_local_origin_files_dir
    # Set type of file
    # Retrieve file from frontend request
    print("Request\n", request)
    print("Files\n", request.files)
    file = request.files['file']

    # Checks if directory exists. Creates it if not
    if not os.path.exists(blastdb_local_origin_files_dir):
        os.mkdir(blastdb_local_origin_files_dir)
    # Set remote file destination
    remote_file_path = "/".join((ssh_workspace.blastdb_remote_origin_files_dir, file.filename))

    # Proceed with the remote upload
    res = upload_picasso_file(file, remote_file_path)
    return jsonify({'output': res})


# Uploads BLAST query FASTA file from frontend to server
@app.route('/upload-blast-file', methods=['POST'])
def upload_blast_file():
    global blast_local_query_files_dir
    # Set type of file
    # Retrieve file from frontend request
    print("Request\n", request)
    print("Files\n", request.files)
    file = request.files['file']

    # Checks if directory exists. Creates it if not
    if not os.path.exists(blast_local_query_files_dir):
        os.mkdir(blast_local_query_files_dir)
    # Set remote file destination
    remote_file_path = "/".join((ssh_workspace.blast_remote_query_files_dir, file.filename))

    # Proceed with the remote upload
    res = upload_picasso_file(file, remote_file_path)

    return jsonify({'output': res})


###################################################

############### RES TABLE FUNCTIONS ###############

@app.route('/parse-tab-file', methods=['POST'])
def parse_tab_file():
    # Parse JSON data from the POST request
    data = json.loads(request.data)
    file_path = data['filePath']
    parsed_data = parse_tsv_to_json(file_path)
    if len(parsed_data) < 1:
        res = jsonify({'success': False, 'data': parsed_data})
    else:
        i = 0
        if len(parsed_data) < 5:
            limit = len(parsed_data)
        else:
            limit = 5
        while i < limit:
            print(parsed_data[i])
            i += 1
        res = jsonify({'success': True, 'data': parsed_data})
    return res


@app.route('/display-alignments', methods=['POST'])
def display_alignments():
    data = json.loads(request.data)
    selected_alignment_path = data['selected_alignment_path']

    # Initialize an empty list to store lines
    ali_data = []

    with open(selected_alignment_path, 'r') as file:
        for line in file:
            # Remove newline characters and append the line
            cleaned_line = line.strip()
            ali_data.append(cleaned_line)
    print(ali_data[1:30])
    return jsonify(ali_data)


# Returns the file name without extension from path
@app.route('/get-file-name', methods=['POST'])
def get_file_name():
    data = json.loads(request.data)
    file_name = os.path.normpath(data['file_name'])
    return jsonify({"file_name": os.path.splitext(os.path.split(file_name)[1])[0]})


@app.route('/get-fasta-hit', methods=['POST'])
def get_fasta_hit():
    try:
        unique_ids = []

        # Retrieve selected hits and BLASTdb from request
        data = json.loads(request.data)["requestData"]
        print("Data\n", data)
        id_list = data['sseqidList']
        print("Id list:\n", id_list)
        blastdb = data['blastdb']
        print("BLASTdb:\n", blastdb)

        # Append id and FASTA sequence
        for id in id_list:
            if id not in unique_ids:
                unique_ids.append(str(id))

        # Get all sseqids for FASTA sequence retrieval
        unique_ids.sort()
        entry = ','.join(unique_ids) if len(unique_ids) > 1 else unique_ids[0]
        # Build command
        if blastdb in ('Pinus_p-long', 'Pinus_p-short'):
            db_path = '/'.join(
                (os.path.dirname(os.path.dirname(ssh_workspace.picasso_path)), 'PINASTER_BLASTDB', blastdb, blastdb))
        else:
            db_path = '/'.join(('data', 'dbs', blastdb, blastdb))
        get_hit_command = f"module load blast_plus/2.15.0+ && blastdbcmd -db {db_path} -entry {entry}"
        full_command = f"cd PINETool_picasso/ && {get_hit_command}"
        # Run the command and capture its output
        out, err, return_code = ssh_picasso_connect_and_execute(full_command)
        print('Out:', out)
        print('Err:', err)
        print(return_code)
        if return_code == 0:
            print(jsonify({'output': out, 'hitsNum': out.count('>')}))
            return jsonify({'output': out, 'hitsNum': out.count('>')})
        else:
            # Command failed, send the error message as a JSON response
            print(jsonify({'error': err}))
            return jsonify({'output': err})
    except Exception as e:
        print('Error getting FASTA hit:', e)
        return jsonify({'error': str(e)})


###################################################

################### ORF FINDER ####################

@app.route('/find-orfs', methods=['POST'])
def find_orfs():
    # Get request data
    data = json.loads(request.data)
    file_name = data['filename']
    seq = data['seq']
    min_len = data['minLen']
    success = False

    try:
        # Process data
        res = get_orfs(file_name, seq, min_len)
        print('ORFS:\n', res)
        success = True
        # Check if res is empty (worn inpu, user must correct)
        if len(res) <= 1:
            res = 'No ORFs found!\n\n   - Check if ORF minimal length is too long for the sequence provided.\n   - Sequence must only contain nucleotides (ACGT) and/or FASTA IDs.'
            success = False
    except Exception as e:
        res = str(e)
    return jsonify({'success': success, 'output': res})


###################################################

################### EXTRACTION ####################
def perform_extraction(extractions, blastdb_path):
    curr_datetime = str(datetime.datetime.now()).replace(':', '-').replace(' ', '_')[0:-7]
    print('Extractions:\n', extractions)
    print('Is it batch?', 'blastdb_path' in extractions[0].keys())
    # Start building command:
    cmd = 'module load blast_plus/2.15.0+ && '

    # Is manual extraction
    if 'blastdb_path' not in extractions[0].keys():
        out_file = f'{curr_datetime}_extraction_from_{os.path.basename(blastdb_path)}.fasta'
        for ext in extractions:
            # Account if user wants full fasta entry
            print('From:', ext["rangeFrom"])
            print('To', ext["rangeTo"])
            if ext["rangeFrom"] == '' and ext["rangeTo"] == '' or ext["rangeFrom"] is None and ext["rangeTo"] is None or \
                    ext["rangeFrom"] == ext["rangeTo"]:
                cmd += f'blastdbcmd -db {blastdb_path} -entry {ext["id"]} && '
            else:
                cmd += f'blastdbcmd -db {blastdb_path} -entry {ext["id"]} -range {ext["rangeFrom"]}-{ext["rangeTo"]} && '

    # Is batch extraction
    else:
        out_file = f'{curr_datetime}_batch_extraction.fasta'
        for ext in extractions:
            # Account if user wants full fasta entry
            print(ext)
            print('From:', ext["rangeFrom"])
            print('To', ext["rangeTo"])
            if ext["rangeFrom"] == ext["rangeTo"] or ext["rangeFrom"] < 0 or ext["rangeTo"] < 0:
                cmd += f'blastdbcmd -db {ext["blastdb_path"]} -entry {ext["id"]} && '
            else:
                cmd += f'blastdbcmd -db {ext["blastdb_path"]} -entry {ext["id"]} -range {ext["rangeFrom"]}-{ext["rangeTo"]} && '
    return cmd, out_file


@app.route('/get-extraction', methods=['POST'])
def get_extraction():
    extractions = request.json.get('extraction')
    blastdb_path = request.json.get('blastdbPath')

    # Set and send extraction command
    return execute_extraction(blastdb_path, extractions)


def execute_extraction(blastdb_path, extractions):
    try:
        # Build extraction command
        cmd, out_file = perform_extraction(extractions, blastdb_path)
        # Trim extra characters
        extraction_command = cmd[0:-4]
        # Prepare command
        full_command = f"cd PINETool_picasso/ && {extraction_command}"
        # Run the command and capture its output
        out, err, return_code = ssh_picasso_connect_and_execute(full_command)
        print('Out:', out)
        print('Err:', err)
        print(return_code)

        if return_code == 0:
            msg = f'Extraction completed Data stored in {out_file}.'
            print(jsonify({'output': out}))
            return jsonify({'success': True, 'message': msg, 'output': out, 'filename': out_file})
        else:
            # Command failed, send the error message as a JSON response
            msg = f'ERROR:\nLOCAL SERVER LOG:\nSomething went wrong...\n\nREMOTE SERVER LOG:\n{err}'
            print(jsonify({'error': err}))
            return jsonify({'success': False, 'message': msg, 'output': ''})

    except Exception as e:
        print('Error extracting sequence:', e)
        msg = f'ERROR:\nLOCAL SERVER LOG:\nSomething went wrong...\n\nREMOTE SERVER LOG:\n{e}'
        return jsonify({'success': False, 'message': msg})


###################################################

# AUX FUNCTION

# Takes TSV file path and transforms the data in JSON format
def parse_tsv_to_json(file_path):
    data = pd.read_csv(file_path, sep="\t")
    data_dict = data.to_dict(orient='records')
    return data_dict


if __name__ == '__main__':
    app.run(debug=True)
