import { Component } from '@angular/core';
import { CommandExecutionService } from 'src/app/backendServices/command-execution.service';

@Component({
  selector: 'app-orf-finder',
  templateUrl: './orf-finder.component.html',
  styleUrls: ['./orf-finder.component.css']
})
export class OrfFinderComponent {
  /* ORF properties */
  fastaText: string = '';
  selectedFastaFile: any | null = null;
  fileContent: string = ''
  isFile: boolean = false
  minLen: number = 7

  /* Progress bar properties */
  inProgress: boolean = false

  /*Alerts properties*/
  informationMessage: string = '';
  errorMessage: string = '';
  successMessage: string = '';

  constructor(private commandExecutionService: CommandExecutionService) { }

  checkValue(event: any) {
    setTimeout(() => {
      if (this.minLen == 0 || this.minLen == null) {
        // Wait for 5 seconds before resetting messages
        this.minLen = 1
        this.resetMessages();
      }
    }, 2000);
  }
  onFileSelected(event: any) {
    const files = event.target.files;
    if (files.length > 0) {
      this.selectedFastaFile = files[0];
      const reader = new FileReader();
      console.log('First char:', this.fileContent.search('>'))

      console.log('File: ', this.selectedFastaFile)
      reader.onload = () => {
        if (reader.result) {
          this.fileContent = reader.result.toString();
          console.log('File content:\n', this.fileContent);
        } else {
          console.error('Failed to read the file.');
        }
      }
      reader.readAsText(this.selectedFastaFile);
      this.isFile = true
    } else {
      this.selectedFastaFile = null; // Set it to an empty string if no file is selected
      this.isFile = false

    }
  }
  findOrfs() {
    this.resetMessages()
    // Check data
    if (this.fileContent == '' || this.fileContent == null) {
      this.errorMessage = 'ERROR: Upload a FASTA file or introduce a sequence to translate.'
      return
    }
    if (this.minLen == 0 || this.minLen == null) {
      this.errorMessage = 'ERROR: Min. ORF length must be at least 1.'
      return
    }
    this.inProgress = true
    // Check for FASTA ID
    if (!this.fileContent.split('\n')[0].includes('>')) {
      this.fileContent = ">query_sequence\n" + this.fileContent
    }
    let fName: string = ''
    if (this.isFile) {
      console.log('File detected')
      this.informationMessage = 'Translating and downloading ORFS from ' + this.selectedFastaFile.name + '...'
      fName = this.selectedFastaFile.name
    } else {
      this.informationMessage = 'Translating and downloading ORFS sequences...'
      fName = "query_sequence"
    }
    console.log(this.informationMessage)

    // Build request data petition
    const requestData = {
      filename: fName,
      seq: this.fileContent,
      minLen: this.minLen * 3
    };
    var outName: string = `${fName.split('.')[0]}-trans_orfs.fasta`
    this.commandExecutionService.findOrfs(requestData).subscribe((response: any) => {
      if (!response.success) {
        this.resetMessages()
        this.errorMessage = 'ERROR: Something went wrong\n\nLOCAL SERVER LOG:\n\n' + response.output
      } else {
        console.log("ORF success:", response.success)
        console.log(response.output)
        console.log('Length:', response.output.length)
        // Create a Blob with the sequence data
        const blob = new Blob([response.output], { type: 'text/plain' });

        // Create a download link
        const a = document.createElement('a');
        a.href = window.URL.createObjectURL(blob);

        // Set the download attribute with the desired file name
        a.download = outName;

        // Trigger a click event to start the download
        a.dispatchEvent(new MouseEvent('click'));

        this.successMessage = 'ORFs sucessfully downloaded! Results stored in ' + outName + '.'
        this.inProgress = false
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
