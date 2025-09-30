import { Component } from '@angular/core';
import { CommandExecutionService } from 'src/app/backendServices/command-execution.service';

@Component({
  selector: 'app-extraction',
  templateUrl: './extraction.component.html',
  styleUrls: ['./extraction.component.css']
})
export class ExtractionComponent {

  databases: { db_name: string, db_path: string }[] = [];
  selectedDatabase: string = ''; // Default selected database name
  selectedDatabasePath: string = ''

  batchFile: any | null = null;
  fileContent: string = '';
  extractions: { entryId: string, rangeFrom: string, rangeTo: string }[] = [];

  inProgress: boolean = false;
  informationMessage: string = '';
  errorMessage: string = '';
  successMessage: string = '';

  constructor(private commandExecutionService: CommandExecutionService) { }

  ngOnInit() {
    // Show at least one empt extraction entry
    this.extractions.push({ entryId: '', rangeFrom: '', rangeTo: '' })
    //Get all databases list (names+paths)
    this.commandExecutionService.loadDatabases(this.selectedDatabase).subscribe((data: any) => {
      this.databases = data.databases;
      console.log(this.databases);
    });

  }

  onDatabaseSelected(selectedDbName: string) {
    this.selectedDatabase = selectedDbName;

    // Find the corresponding db_path
    const selectedDbEntry = this.databases.find(db => db.db_name === selectedDbName);

    // Get BLASTdb_path
    this.selectedDatabasePath = selectedDbEntry?.db_path || 'No path found';

    console.log('Db path: ', this.selectedDatabasePath)
  }

  onFileSelected(event: any) {
    const files = event.target.files;
    if (files.length > 0) {
      this.batchFile = files[0];
      const reader = new FileReader();
      console.log('File: ', this.batchFile)
      reader.onload = () => {
        if (reader.result) {
          this.fileContent = reader.result.toString();
          const entries = this.readBatchFile();
          console.log('Entries:\n', entries);
          console.log('Content:\n', this.fileContent);
        } else {
          console.error('Failed to read the file.');
        }
      }
      reader.readAsText(this.batchFile);
    } else {
      this.batchFile = null; // Set it to an empty string if no file is selected
    }
  }

  addExtraction() {
    this.resetMessages()
    // Add a new extraction object to the array
    this.extractions.push({ entryId: '', rangeFrom: '', rangeTo: '' });
  }

  removeExtraction(index: number) {
    // Remove the extraction object at the specified index
    console.log(this.extractions.length)
    if (this.extractions.length > 1) {
      this.extractions.splice(index, 1);
    }
    else {
      this.errorMessage = 'ERROR: Cannot remove the only extraction entry!'
      console.error(this.errorMessage)
    }
  }

  getExtractions() {
    if (!this.selectedDatabasePath) {
      this.errorMessage = 'Please, select a database.'
      return
    }
    this.inProgress = true
    var extractionList: any[] = []
    // Loop through each extraction in extractions
    for (const extraction of this.extractions) {
      // Make a tuple for each extraction entry
      const ext = {
        id: extraction.entryId,
        rangeFrom: extraction.rangeFrom,
        rangeTo: extraction.rangeTo
      };
      // Perform data checks
      if (!extraction.entryId || !extraction.rangeFrom && extraction.rangeTo || extraction.rangeFrom && !extraction.rangeTo) {
        this.resetMessages()
        this.errorMessage = 'ERROR: Extraction data is missing. Please, fill all required fields.'
        return
      }
      else if (Number(extraction.rangeTo) - Number(extraction.rangeFrom) < 0) {
        this.resetMessages()
        this.errorMessage = 'ERROR: Start index cannot be greater than end index.'
        return
      }
      console.log('Added ext:', ext)
      console.log('JSONfied:', JSON.stringify(ext))
      // Append extractions to request
      extractionList.push(ext);
    }
    return extractionList
  }

  readBatchFile() {
    const lines = this.fileContent.split('\n');
    const entries = [];

    for (const line of lines) {
      const trimmedLine = line.trim();
      // Skip blank lines and comment lines starting with '#'
      if (trimmedLine === '' || trimmedLine.startsWith('#')) {
        continue;
      }
      // Get parameters from line    
      const [blastdbPath, id, rangeFrom, rangeTo] = trimmedLine.split(',');
      console.log('Parameters:\n', blastdbPath, id, rangeFrom, rangeTo)
      // Build entry from params. If no range is provided, input -1 in both indexes
      if (blastdbPath && id) {
        const entry = {
          blastdb_path: blastdbPath,
          id: id,
          rangeFrom: rangeFrom ? parseInt(rangeFrom) : -1,
          rangeTo: rangeTo ? parseInt(rangeTo) : -1
        };
        // Add entry to entry list
        entries.push(entry);
      }
    }
    return entries;
  }


  extractSequences() {
    this.resetMessages()
    this.inProgress = true
    var extractionList
    if (this.batchFile == null) {
      extractionList = this.getExtractions()
      this.informationMessage = 'Extracting sequences from ' + this.selectedDatabase + ' ...'
    }
    else {
      extractionList = this.readBatchFile()
      this.informationMessage = 'Extracting sequences from ' + this.batchFile.name + ' batch file...'

    }
    console.log('Ext. list:', extractionList)
    // Append BLASTdb to request
    const requestData = {
      blastdbPath: this.selectedDatabasePath,
      extraction: extractionList
    };
    console.log('Sending:', requestData)
    // Send request to backend for processing
    this.commandExecutionService.executeGetExtraction(requestData).subscribe((response: any) => {
      this.inProgress = false
      this.informationMessage = ''
      console.log(response)
      console.log('Success?', response.success)
      if (response.success) {
        this.successMessage = response.message
        console.log(response.message)

        // Create a Blob with the response output
        const blob = new Blob([response.output], { type: 'text/plain' });

        // Create a download link
        const a = document.createElement('a');
        a.href = window.URL.createObjectURL(blob);

        // Set the download attribute with the desired file name
        a.download = response.filename;

        // Trigger a click event to start the download
        a.dispatchEvent(new MouseEvent('click'));

      }
      else {
        this.errorMessage = response.message
      }
    });
  }

  resetMessages() {
    this.inProgress = false
    this.informationMessage = '';
    this.errorMessage = '';
    this.successMessage = '';
  }
}
