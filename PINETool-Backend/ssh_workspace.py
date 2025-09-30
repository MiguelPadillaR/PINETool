class SSHWorkspace:
    _instance = None

    def __new__(cls, hostname, default_user='', default_password=''):
        if not cls._instance:
            cls._instance = super().__new__(cls)
            cls._instance.hostname = hostname
            cls._instance.username = default_user
            cls._instance.password = default_password
            cls._instance.update_paths()
        return cls._instance

    def __init__(self, hostname, default_user='', default_password=''):
        # Ensure that __new__ has been called before initializing
        pass

    def update_credentials(self, new_user, new_password):
        self.username = new_user
        self.password = new_password
        self.update_paths()

    def update_paths(self):
        self.picasso_path = '/'.join(('/mnt/home/users/cvi_114_uma', self.username, 'PINETool_picasso/data'))
        self.history_remote_dir = '/'.join((self.picasso_path, "BLAST_results"))
        self.blastdb_remote_origin_files_dir = '/'.join((self.picasso_path, "fastaDbFiles"))
        self.blast_remote_query_files_dir = '/'.join((self.picasso_path, "fastaBlastFiles"))

# Create the shared variable
hostname = 'picasso.scbi.uma.es'
ssh_workspace = SSHWorkspace(hostname=hostname)
