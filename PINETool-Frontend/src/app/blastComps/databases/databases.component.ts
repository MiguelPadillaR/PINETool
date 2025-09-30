import { Component, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DatabaseListComponent } from '../database-list/database-list.component';
import { AccordionModule } from 'ngx-bootstrap/accordion';
import { CommandExecutionService } from 'src/app/backendServices/command-execution.service';
import { FormsModule } from '@angular/forms';
import { TabsModule } from 'ngx-bootstrap/tabs';
import { AlertModule } from 'ngx-bootstrap/alert';
import { ProgressBarModule } from 'primeng/progressbar';


@Component({
  selector: 'app-databases',
  standalone: true,
  imports: [
    CommonModule,
    DatabaseListComponent,
    AccordionModule,
    FormsModule,
    TabsModule,
    AlertModule,
    ProgressBarModule,
  ],
  templateUrl: './databases.component.html',
  styleUrls: ['./databases.component.css']
})
export class DatabasesComponent {
  @ViewChild('uploadAlert') uploadAlert: any; // ViewChild for the alert

  /* Database creation properties */
  database_name: string = '';
  output: string = ''
  selectedDbType: string = 'nucl';
  selectedFastaFile: File | null = null;

  /* Local database properties */
  databases: { db_name: string, db_path: string }[] = [];
  selectedDatabase: string = ''; // Default selected database name
  selectedDatabasePath: string = '';
  commandResponse: string = '';

  inProgress: boolean = false

  /*Alerts properties*/
  informationMessage: string = '';
  errorMessage: string = '';
  successMessage: string = '';


  constructor(private commandExecutionService: CommandExecutionService) { }

  ngOnInit() {
    // Get all databases list (names+paths)
    this.commandExecutionService.loadDatabases(this.selectedDatabase).subscribe((data: any) => {
      if (data.error!) {
        console.error(data.error)
      }
      this.databases = data.databases;
      console.log(this.databases);
    });
  }

  onFileSelected(event: any) {
    const files = event.target.files;
    if (files.length > 0) {
      // Get the file name
      this.selectedFastaFile = files[0];
      console.log(files)
      console.log('File selected:', files[0])
    } else {
      this.selectedFastaFile = null; // Set it to an empty string if no file is selected
    }
  }
  generateDatabase() {
    // Reset user interface elements
    this.resetMessages()
    this.inProgress = false

    if (this.selectedFastaFile) {
      this.informationMessage = 'Uploading file to server...';
      this.inProgress = true
      console.log(this.informationMessage);
      // Upload the file to the server
      const formData = new FormData();
      formData.append('file', this.selectedFastaFile);
      console.log('Sending:', formData)
      // Send to server
      this.commandExecutionService.uploadDbFile(formData).subscribe((response: any) => {
        this.successMessage = response.output
        console.log('Response received:', this.successMessage);
        this.informationMessage = 'Generating database. Please wait...'
        this.successMessage = ''
        console.log(this.informationMessage);
        // Get data to generate BLASTdb
        const requestData = {
          db_type: this.selectedDbType,
          fasta_file_name: this.selectedFastaFile!.name,
          output_db_name: this.database_name.replace(/ /g, '_') || this.selectedFastaFile!.name.split('.').slice(0, -1).join('') + '_db',
        };
        console.log(requestData);

        // Send to server
        this.commandExecutionService.executeCreateBLASTdb(requestData).subscribe((response: any) => {
          console.log('Llega esto:', response)
          // Update the database list
          this.commandExecutionService.loadDatabases(this.selectedDatabase).subscribe((data: any) => {
            this.databases = data.databases;
          });
          // Creation of the BLAST database is complete
          if (confirm(response.output)) {
            this.inProgress = false;
            console.log('Response received 1:', response);
            console.log('Response received 2:', this.successMessage);
            window.location.reload()
          }
          else {
            this.inProgress = false;
            console.log('Response received 3:', this.successMessage);
            window.location.reload()
          }
        });
      });
    }
    else {
      this.errorMessage = 'No FASTA file detected. Please, check uploaded files.'
      console.error(this.errorMessage)
    }
  }
  onDatabaseSelected(selectedDbName: string) {
    this.selectedDatabase = selectedDbName;

    // Find the corresponding db_path
    const selectedDbEntry = this.databases.find(db => db.db_name === selectedDbName);

    // Get BLASTdb_path
    this.selectedDatabasePath = selectedDbEntry?.db_path || 'No path found';
  }
  getBlastDbInfo() {
    // Reset user interface elements
    this.resetMessages()
    this.inProgress = false

    // Ensure that this.selectedDatabase contains the selected database name
    if (!this.selectedDatabase) {
      this.errorMessage = 'No database selected'
      console.error(this.errorMessage);
      return;
    }
    // Construct the command
    else {
      const requestData = {
        selected_database_path: this.selectedDatabasePath,
      };
      console.log(requestData);
      this.executeGetBLASTdbInfo(requestData);
    }

  }
  executeGetBLASTdbInfo(this: any, requestData: any) {
    console.log(requestData);
    this.informationMessage = 'Getting database information...'
    this.inProgress = true
    console.log(this.informationMessage);
    this.commandExecutionService.executeGetBLASTdbInfo(requestData).subscribe((response: any) => {
      this.successMessage = 'Proccess completed'
      this.inProgress = false
      this.commandResponse = response.output
    });
  }
  deleteDatabase() {
    // Reset user intereface elements
    this.resetMessages()
    this.inProgress = false
    // Ensure that this.selectedDatabase contains the selected database name
    if (!this.selectedDatabase) {
      this.errorMessage = 'Select a database to delete'
      console.error(this.errorMessage);
      return;
    }
    if (confirm('Are you sure you want to delete ' + this.selectedDatabase + '?')) {
      // Send request to server
      this.inProgress = true
      this.commandExecutionService.executeDeleteBLASTdb(this.selectedDatabase).subscribe((response: any) => {
        // Print deletion status
        this.successMessage = response.output
        this.inProgress = false
        console.log('Response received:', this.successMessage);
        if (confirm(this.successMessage)) {
          window.location.reload()
        }
        else {
          window.location.reload()
        }
      });
    }
  }
  // ALERT AUX METHOD
  resetMessages() {
    this.informationMessage = ''
    this.errorMessage = ''
    this.successMessage = ''
  }
}