import { Component } from '@angular/core';
import { CommandExecutionService } from 'src/app/backendServices/command-execution.service';

@Component({
  selector: 'app-blast',
  templateUrl: './blast.component.html',
  styleUrls: ['./blast.component.css']
})

export class BLASTComponent {
  /* BLAST properties */
  fasta_files_dir: string = '~/PINETool/AngularBackend/fastaBlastFiles'; // MOSTRAR ESTO DESDE EL BACKEND
  selectedBlastType: string = 'blastn';
  selectedTask: string = 'megablast'
  fasta_text_sequence: string = '';
  selectedFastaFile: File | null = null;

  /* Advanced params properties */
  evalue: number = 10.0;
  gapOpen: number = 5
  wordSize: number = 11
  addExtraction: boolean = false;
  disableExtRange = true;
  extRange: number | null = !this.disableExtRange ? 2000 : null;
  extEntries: number = 10;

  /* Local database properties */
  databases: { db_name: string, db_path: string }[] = [];
  selectedDatabase: string = ''; // Default selected database name
  selectedDatabasePath: string = '';

  /* Progress bar properties */
  inProgress: boolean = false

  /*Alerts properties*/
  informationMessage: string = '';
  errorMessage: string = '';
  successMessage: string = '';

  constructor(private commandExecutionService: CommandExecutionService) { }

  ngOnInit() {
    //Get all databases list (names+paths)
    this.commandExecutionService.loadDatabases(this.selectedDatabase).subscribe((data: any) => {
      this.databases = data.databases;
      console.log(this.databases);
    });
  }
  updateBlastParams() {
    if (this.selectedBlastType === 'blastn') {
      this.wordSize = 11;
    } else {
      this.wordSize = 7;
    }
    switch (this.selectedBlastType) {
      case 'blastn':
        this.selectedTask = 'megablast';
        break;
      case 'blastp':
        this.selectedTask = 'blastp';
        break;
      case 'blastx':
        this.selectedTask = 'blastx';
        break;
      case 'tblastn':
        this.selectedTask = 'tblastn';
        break;
      default:
        this.selectedTask = '';
    }
  }
  onFileSelected(event: any) {
    const files = event.target.files;
    if (files.length > 0) {
      // Get the file name
      this.selectedFastaFile = files[0];
    } else {
      this.selectedFastaFile = null; // Set it to an empty string if no file is selected
    }
  }
  updateAutoExtraction(){
    this.addExtraction = !this.addExtraction;
    console.log("addExtraction",this.addExtraction, this.extEntries, this.extRange);
  }
  launchBlast() {
    // Reset user interface elements
    this.resetMessages()
    // If the FASTA file is uploaded and the textbox has a sequence, the FASTA file will take preference by deleting the textbox value. 
    // Else, use the sequence
    // Both are sent, but backend will sort the preference

    // Ensure that this.selectedDatabase contains the selected database name
    if (!this.selectedDatabase) {
      this.errorMessage = 'No database selected.'
      console.error(this.errorMessage);
      return;
    }

    if (!this.selectedFastaFile && !this.fasta_text_sequence) {
      this.errorMessage = "Sequence input needed (upload FASTA file or introduce query sequence)"
      console.error(this.errorMessage);
    }
    if (this.addExtraction) {
      console.log("Checking extractions status...", this.addExtraction,this.extEntries,this.extRange)
      if ((this.extRange as number) < 1 || (this.extEntries as number) < 1) {
        this.errorMessage = 'Missing extraction parameters. Verify all parameters are > 0.'
        console.error(this.errorMessage);
        return;

      }
    }
    if (!! this.selectedFastaFile!) {
      // Get BLASTdb path
      this.onDatabaseSelected(this.selectedDatabase)
      this.inProgress = false
      this.informationMessage = 'Sending uploading request...'
      this.inProgress = true
      console.log(this.informationMessage);
      // Upload the file to the server
      const formData = new FormData();
      formData.append('file', this.selectedFastaFile!);
      this.commandExecutionService.uploadBlastFile(formData).subscribe((response: any) => {
        console.log(String(response))
        if (String(response.output).includes('error') || String(response.output).includes('Error')) {
          this.errorMessage = response.output
          this.inProgress = false
          console.error(this.errorMessage)
        }
        else {
          this.successMessage = response.output
          this.inProgress = false
          console.log('Response received:', this.successMessage);
          // Use file to launch BLAST query
          this.sendBLASTquery();
        }
      });
    }
    else {
      // Use pasted sequence to launch BLAST
      this.sendBLASTquery();
    }
  }
  sendBLASTquery() {
    const requestData = {
      blast_type: this.selectedBlastType,
      blast_task: this.selectedTask,
      query_file: this.selectedFastaFile?.name,
      query_sequence: this.fasta_text_sequence,
      database_dir: this.selectedDatabasePath,
      evalue: this.evalue,
      gap_open: Math.floor(this.gapOpen),
      word_size: Math.floor(this.wordSize),
      add_extraction: this.addExtraction,
      ext_range: this.extRange,
      ext_entries: this.extEntries,
    };
    console.log(requestData);
    //Send to server
    this.successMessage = ''
    this.informationMessage = 'Performing BLAST. This could take some time...'
    this.inProgress = true
    console.log(this.informationMessage);
    this.commandExecutionService.executeBLAST(requestData).subscribe((response: any) => {
      console.log(String(response.output))
      if (String(response.output).includes('error') || String(response.output).includes('Error')) {
        this.informationMessage = ''
        this.errorMessage = response.output
        this.inProgress = false
        console.error(this.errorMessage)
      }
      else {
        this.successMessage = response.output
        this.inProgress = false
        console.log('Response received:', this.successMessage);
        console.log("Extraction Success?", response.extractionSuccess)
        // Check for and download automated extractions
        if(response.extractionSuccess){
        console.log("Extraction Output\n", response.extractionOutput)
          // Create a Blob with the response output
          const blob = new Blob([response.extractionOutput], { type: 'text/plain' });

          // Create a download link
          const anchor = document.createElement('a');
          anchor.href = window.URL.createObjectURL(blob);

          // Set the download attribute with the desired file name
          anchor.download = response.extractionFilename;

          // Trigger a click event to start the download
          anchor.dispatchEvent(new MouseEvent('click'));
        }
      }
    },
      (error: any) => {
        this.informationMessage = ''
        // Handle timeout error or other errors
        this.errorMessage = 'ERROR: ' + error;
        this.inProgress = false;
        console.error(this.errorMessage);
      });
  }

  onDatabaseSelected(selectedDbName: string) {
    this.selectedDatabase = selectedDbName;

    // Find the corresponding db_path
    const selectedDbEntry = this.databases.find(db => db.db_name === selectedDbName);

    // Get BLASTdb_path
    this.selectedDatabasePath = selectedDbEntry?.db_path || 'No path found';
  }
  // ALERT AUX METHOD
  resetMessages() {
    this.informationMessage = ''
    this.errorMessage = ''
    this.successMessage = ''
  }

}
