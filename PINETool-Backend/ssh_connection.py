import time

import paramiko
import os
from ssh_workspace import *

update = False


def ssh_picasso_connect_and_execute(command):
    print('SSH CONNECTION VARS:', hostname, ssh_workspace.username, ssh_workspace.password[0])
    # Create an SSH client
    client = paramiko.SSHClient()

    # Automatically add the server's host key (this is insecure and should be avoided in production)
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())

    try:
        # Connect to the SSH Picasso server
        client.connect(hostname, username=ssh_workspace.username, password=ssh_workspace.password)

        print(command)
        # Execute the command
        stdin, stdout, stderr = client.exec_command(command)
        # Get and decode output, error msg and return code
        out = stdout.read().decode("utf-8")
        err = stderr.read().decode("utf-8")
        return_code = stdout.channel.recv_exit_status()

    except Exception as e:
        err = f"An error occurred: {e}"
        print(err)
        out = ''
        return_code = '-1'

    finally:
        # Close the SSH connection
        client.close()
        return (out, err, return_code)


def upload_picasso_file(local_file, remote_file_path):
    init_time = time.time()
    # Create an SSH client
    client = paramiko.SSHClient()

    # Print the type of local_file
    print(f"Type of local_file: {type(local_file)}")

    # Check if local_file is a file-like object
    if not hasattr(local_file, 'read'):
        print("local_file is not a file-like object.")
        return "Error: local_file is not a file-like object."

    # Automatically add the server's host key (this is insecure and should be avoided in production)
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    try:
        # Connect to the SSH Picasso server
        client.connect(hostname, username=ssh_workspace.username, password=ssh_workspace.password)

        # Create an SFTP session
        sftp = client.open_sftp()

        print("Remote:", remote_file_path)
        stdin, stdout, stderr = client.exec_command(
            f'[ -d {os.path.split(remote_file_path)[0]} ] && echo "True" || echo "False"')
        print('Remote exists?', stdout.read().strip())

        # Attempt to create the remote directory if it doesn't exist
        client.exec_command(f'mkdir -p {os.path.split(remote_file_path)[0]}')

        # Upload the file
        sftp.putfo(local_file, remote_file_path)

        # Get total duration
        dur = time.time() - init_time
        msg = f"File uploaded successfully to:\t{remote_file_path}\nProcess time: {int(dur / 60)}m {round(dur % 60, 2)}s"
        print(msg)
        return msg
    except Exception as e:
        msg = f"An error occurred: {e}"

    finally:
        client.close()
        return msg


def download_folder(remote_files_list, local_folder):
    # Create an SSH client
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())

    try:
        # Connect to the SSH server
        client.connect(hostname, username=ssh_workspace.username, password=ssh_workspace.password)

        # Use sftp to transfer files
        with client.open_sftp() as sftp:
            for remote_file in remote_files_list:
                local_file = '/'.join((local_folder, os.path.basename(remote_file)))
                sftp.get(remotepath=remote_file, localpath=local_file)

        msg = f"File downloaded successfully\nfrom\t{remote_file}\nto\t{local_file}"
        print(msg)
        return msg

    except Exception as e:
        print(f"An error occurred while downloading the folder: {e}")

    finally:
        # Close the SSH connection
        client.close()


def download_picasso_file(remote_file_path, local_destiny_path):
    # Reformat path
    local_destiny_path = local_destiny_path.replace('\\', '/')

    # Create an SSH client
    client = paramiko.SSHClient()

    # Automatically add the server's host key (this is insecure and should be avoided in production)
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    print("Local:", local_destiny_path)
    print('Local exists?', os.path.exists(local_destiny_path))

    if not os.path.exists(local_destiny_path):
        try:
            # Connect to the SSH Picasso server
            client.connect(hostname, username=ssh_workspace.username, password=ssh_workspace.password)

            # Create an SFTP session
            sftp = client.open_sftp()
            print("Remote:", remote_file_path)
            stdin, stdout, stderr = client.exec_command(
                f'[ -d {os.path.split(remote_file_path)[0]} ] && echo "True" || echo "False"')
            print('Remote exists?', stdout.read().strip())

            # Attempt to create the remote directory if it doesn't exist
            client.exec_command(f'mkdir -p {os.path.split(remote_file_path)[0]}')

            # Download the file
            sftp.get(remote_file_path, local_destiny_path)

            msg = f"File downloaded successfully\nfrom\t{remote_file_path}\nto\t{local_destiny_path}"
            print(msg)
            return msg

        except Exception as e:
            print(f"An error occurred: {e}")

        finally:
            # Close the SSH connection
            client.close()


def delete_remote_file(file_name, type):
    picasso_destiny_path = ''
    if type == 'db':
        picasso_destiny_path = 'PINETool_picasso/data/fastaDbFiles'
    elif type == 'blast':
        picasso_destiny_path = 'PINETool_picasso/data/fastaBlastFiles'

    # Create an SSH client
    client = paramiko.SSHClient()

    # Automatically add the server's host key (this is insecure and should be avoided in production)
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())

    try:
        # Connect to the SSH Picasso server
        client.connect(hostname, username=ssh_workspace.username, password=ssh_workspace.password)

        # Create an SFTP session
        sftp = client.open_sftp()

        # Get the remote file full path
        remote_file_path = os.path.join(picasso_destiny_path, os.path.basename(file_name))

        # Delete the remote file
        sftp.remove(remote_file_path)

        message = f"File '{remote_file_path}' deleted successfully"

        return message


    except Exception as e:
        print(f"An error occurred: {e}")

    finally:
        # Close the SSH connection
        client.close()
