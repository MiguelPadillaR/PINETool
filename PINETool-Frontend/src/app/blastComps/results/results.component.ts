import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CommandExecutionService } from 'src/app/backendServices/command-execution.service';
import { BlastHistoryComponent } from "../blast-history/blast-history.component";
import { TabResults } from './tab-results';
import * as XLSX from 'xlsx';
import * as jsPDF from 'jspdf';
import 'jspdf-autotable';
import { AccordionModule } from 'ngx-bootstrap/accordion';
import { AlertModule } from 'ngx-bootstrap/alert';
import { ProgressBarModule } from 'primeng/progressbar';

@Component({
  selector: 'app-results',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    BlastHistoryComponent,
    AccordionModule,
    AlertModule,
    ProgressBarModule,
  ],
  templateUrl: './results.component.html',
  styleUrls: ['./results.component.css'],
})

export class ResultsComponent {
  /* Results properties */
  selectedFileName : string = ''
  tabulatedResultPath: string = '';
  alignmentResultPath: string = '';
  history: any[] = [];
  tabulatedResults: TabResults[] = [];
  
  /* Hit Ext properties */
  currBlastdb:string = ''
  currBlastdbPath:string = ''
  databases: { db_name: string, db_path: string }[] = [];
  extractions: { entryId: string, rangeFrom: string, rangeTo: string }[] = [];
  sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  /* Table properties */
  selectedAll: boolean = false;
  tabulatedFileName : string = '';
  selectedRows: TabResults[] = [];
  
  /* Alert properties */
  errorMessage: string = ''
  inProgress: boolean = false;

  /* Table properties */
  sortedColumn: string = '';
  isAscending: boolean = true;
  searchQuery: string = '';
  currentPage: number = 1;
  itemsPerPage: number = 15; // You can adjust this based on your preference

  constructor(private commandExecutionService: CommandExecutionService) {}
  
  ngOnInit() {
    // Get most recent result files
    this.commandExecutionService.executeGetResultFiles().subscribe(async(data: any) => {
      if (data.recent_ali_file == ''){
        this. errorMessage = data.message
        console.error(this.errorMessage)
      }
      else{
        console.log(data.message)
        this.tabulatedResultPath = data.recent_tab_file
        this.alignmentResultPath = data.recent_ali_file
        this.history = data.history
        this.selectedFileName = this.history[0][0]
        console.log("History\n",this.history)
        console.log("Tab path\n",this.tabulatedResultPath)
        console.log("Align path\n",this.alignmentResultPath)
        this.executeParseTabFile(this.tabulatedResultPath)
        
        await this.sleep(200); // Give some time to parse the data
        this.getBlastdbInfo()
      }
    });    
  }
  async onFileSelected(event: { fileName: string, tabFile: string; aliFile: string }) {
    this.selectedRows = []
    this.selectedFileName = event.fileName
    this.tabulatedResultPath = event.tabFile;
    this.alignmentResultPath = event.aliFile;
    console.log("Selected Tab\n", this.tabulatedResultPath, "\nSelected ali\n", this.alignmentResultPath)
    this.executeParseTabFile(this.tabulatedResultPath)

    await this.sleep(200); // Give some time to parse the data
    this.getBlastdbInfo()
  }
  async getBlastdbInfo(){
    // Get current BLASTdb
    this.currBlastdb = this.tabulatedResults[0].blastdb
    this.commandExecutionService.loadDatabases(this.currBlastdb = this.tabulatedResults[0].blastdb
      ).subscribe((data: any) => {
      this.databases = data.databases;
      console.log(this.databases);
    });
    await this.sleep(1200);
    // Find the corresponding db_path
    const selectedDbEntry = this.databases.find(db => db.db_name === this.currBlastdb);
    // Get BLASTdb_path
    this.currBlastdbPath = selectedDbEntry?.db_path || 'No path found';
    
    console.log('Results BLASTdb path:', this.currBlastdbPath)
     
  }
  executeParseTabFile(filePath : string){
    this.errorMessage = ''
    console.log("Sending request...")
    return this.commandExecutionService.executeParseTabFile(filePath).subscribe((response: any) => {
      console.log('Success on retrieving tab data?', response.success);
      console.log('Tabulated data received:', response.data);

      if (response.success == true){
        // Get parsed file
        this.tabulatedResults = response.data
        console.log("Parse data\n",this.tabulatedResults)
      } else {
        this.errorMessage = 'ERROR: BLAST search for '+ this.selectedFileName +' returned no results.'
        this.tabulatedResults = [] 
      }
    });
  }
  filterResults() {
    if (!this.searchQuery) {
      // If the search query is empty, display all results
      return this.tabulatedResults;
    }
    // If there is a search query, filter the results based on it
    return this.tabulatedResults.filter(result => {
      return (
        result.blastdb.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        result.qseqid.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        result.sseqid.toString().toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        result.pident.toString().toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        result.length.toString().toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        result.mismatch.toString().toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        result.gapopen.toString().toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        result.qstart.toString().toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        result.qend.toString().toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        result.sstart.toString().toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        result.send.toString().toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        result.evalue.toString().toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        result.bitscore.toString().toLowerCase().includes(this.searchQuery.toLowerCase())         );
    });
  }
  sortData(column: string) {
    if (column === this.sortedColumn) {
      // If the same column is clicked again, toggle the sorting direction
      this.isAscending = !this.isAscending;
    } else {
      // If a different column is clicked, set it as the new sorted column
      this.sortedColumn = column;
      this.isAscending = true;
    }
    // Sort the data based on the selected column and direction
    this.tabulatedResults.sort((a, b) => {
    // Use a type assertion to tell TypeScript that column is a valid property
    if ((a as any)[column] > (b as any)[column]) return this.isAscending ? 1 : -1;
    if ((a as any)[column] < (b as any)[column]) return this.isAscending ? -1 : 1;
    return 0;
    });
  }
  toggleRowSelection(row: TabResults) {
    row.selected = !row.selected;
    if (row.selected) {
      this.selectedRows.push(row);
      console.log("Row selected! sseqid is ", row.sseqid);
    } else {
      const index = this.selectedRows.findIndex(selectedRow => selectedRow.sseqid === row.sseqid);
      if (index !== -1) {
        this.selectedRows.splice(index, 1);
      }
    }
  }
  toggleAllRowSelection(rows: TabResults[]) {
    // Check if all rows are already selected
    const allSelected = rows.every(row => row.selected);

    if (allSelected) {
        // If all rows are selected, deselect all rows
        rows.forEach(row => {
            row.selected = false;
            const index = this.selectedRows.findIndex(selectedRow => selectedRow.sseqid === row.sseqid);
            if (index !== -1) {
                this.selectedRows.splice(index, 1);
            }
        });
    } else {
        // If not all rows are selected, select all rows
        rows.forEach(row => {
            if (!row.selected) {
                row.selected = true;
                this.selectedRows.push(row);
                console.log("Row selected! sseqid is ", row.sseqid);
            }
        });
    }
}
  selectAllEntries() {
    this.toggleAllRowSelection(this.filterResults());
  }
  getFilteredPaginatedResults(): TabResults[] {
    const filteredResults = this.filterResults();
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;
    return filteredResults.slice(startIndex, endIndex);
  }
  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
    }
  }
  nextPage() {
    const maxPage = Math.ceil(this.tabulatedResults.length / this.itemsPerPage);
    if (this.currentPage < maxPage) {
      this.currentPage++;
    }
  }
  getPages(): number[] {
    const maxPage = Math.ceil(this.filterResults().length / this.itemsPerPage);
    return Array.from({ length: maxPage }, (_, i) => i + 1);
  }
  getDisplayedPages(): number[] {
    const totalPages = this.getPages().length;
    const currentPage = this.currentPage;
    const displayLimit = 20;
  
    let startPage = 1;
    let endPage = totalPages;
  
    if (totalPages > displayLimit) {
      const halfLimit = Math.floor(displayLimit / 2);
      startPage = Math.max(currentPage - halfLimit, 1);
      endPage = Math.min(startPage + displayLimit - 1, totalPages);
  
      if (endPage - startPage + 1 < displayLimit) {
        startPage = Math.max(endPage - displayLimit + 1, 1);
      }
    }
  
    return Array.from({ length: endPage - startPage + 1 }, (_, i) => startPage + i);
  }
  getFastaHit() {
    this.errorMessage = ''
    if (this.selectedRows.length == 0){
      this.errorMessage = "ERROR: No selected hits detected. Please select at least one."
    } else {
      this.inProgress = true
      // Gather sseqid values from selected rows
      const sseqidList = this.selectedRows.map(row => row.sseqid);
      console.log("IDs LIST:\n", sseqidList);

      // Assuming all selected rows should have the same blastdb value
      const blastdb = this.selectedRows.length > 0 ? this.selectedRows[0].blastdb : '';
      console.log("BLASTDB:\n", blastdb);

      // Create an object with the data
      const requestData = {
        sseqidList: sseqidList,
        blastdb: blastdb      
      }
      console.log(requestData);
      // Send sseqids to backend to retrieve the corresponding FASTA files
      this.commandExecutionService.executeGetFastaHit(requestData).subscribe((response: any) => {
        // Get FASTA sequence in lines array
        const fastaLines = response.output;
        // Open window
        this.openNewTabWithRawData(fastaLines)
      });
    }
    this.inProgress = false
  }
  downloadSelected(){
    this.errorMessage = ''
    console.time('downloadSelected')
    if (this.selectedRows.length == 0) {
      this.errorMessage = "ERROR: No selected hits detected. Please select at least one."
    } else {
      this.inProgress = true
      var extractionList: any[] = []
      for (const row of this.selectedRows){
        // Assert index order
        var start = row.sstart
        var end = row.send
        if (start > end){
        start = row.send
        end = row.sstart
        }
        // Make a tuple for each extraction entry
        const ext = {
          id: row.sseqid,
          rangeFrom: start,
          rangeTo: end
        };
        extractionList.push(ext);
      }
      console.timeEnd('downloadSelected')
      console.time()
      // Append BLASTdb to request
      const requestData = {
        blastdbPath: this.currBlastdbPath,
        extraction : extractionList
      };
      console.log('Sending:', requestData)
      // Send request to backend for processing
      this.commandExecutionService.executeGetExtraction(requestData).subscribe((response: any) => {
        console.log(response)
        if (response.success){
          console.log(response.message)
          console.log(response.output)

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
        else{
          this.errorMessage = response.message
        }
        console.timeEnd()
      });
    }
    this.inProgress = false
  }
  downloadHits(){
    this.errorMessage = ''
    if (this.selectedRows.length == 0) {
      this.errorMessage = "ERROR: No selected hits detected. Please select at least one."
    } else {  
      this.inProgress = true

      // Gather sseqid values from selected rows
      const sseqidList = this.selectedRows.map(row => row.sseqid);
      console.log("IDs LIST:\n", sseqidList);
    
      // Assuming all selected rows should have the same blastdb value
      const blastdb = this.selectedRows.length > 0 ? this.selectedRows[0].blastdb : '';
      console.log("BLASTDB:\n", blastdb);
    
      // Create an object with the data
      const requestData = {
        sseqidList: sseqidList,
        blastdb: blastdb      
      }
      console.log(requestData);

      // Send sseqids to backend to retrieve the corresponding FASTA files
      this.commandExecutionService.executeGetFastaHit(requestData).subscribe((response: any) => {
        // Create a Blob with the sequence data
        const blob = new Blob([response.output], { type: 'text/plain' });

        // Create a download link
        const a = document.createElement('a');
        a.href = window.URL.createObjectURL(blob);

        // Set the download attribute with the desired file name
        a.download = `${blastdb}-${response.hitsNum}_hits.fasta`;

        // Trigger a click event to start the download
        a.dispatchEvent(new MouseEvent('click'));
      });
    }
    this.inProgress =  false
  }
  viewAllAlignments(){
    this.errorMessage = ''
    if (this.tabulatedResults.length == 0) {
      this.errorMessage = 'ERROR: No data found on hit table.'
    } else {
      console.log(this.alignmentResultPath)
      this.executeDisplayAlignments(this.alignmentResultPath)
    }
  }
  executeDisplayAlignments(filePath: string) {
    console.log("Sending request...")
    return this.commandExecutionService.executeDisplayAlignments(filePath).subscribe((response: any) => {
      console.log('Alignment data received:', response);
      // Show the response data in new window
      let rawData = '';
      let i = 0
      let j = 0
      while (i+2 <= response.length) {
        // Add a div between hit alignments
        if (response[i].includes('Query= ')) {
          rawData += '####################################################################################################\n\n';
        }
        if (response[i].includes('>')) {
          rawData += '----------------------------------------------------------------------------------------------------\n\n';
        }
        // Fix alignment spacing
        if (response[i].startsWith('Query  ')) {
          // Append current line
          rawData += response[i] + '\n';
          // Get current 'Query' line length
          var l1 = response[i].trim().length
          if (response[i-4].startsWith('Query  ')) {
            l1 = response[i].trim().length - 1
          }
          // Add padding to align next line
          i++
          var padding = Math.abs(l1 - response[i].trim().length - 4)
          const paddedLine = ' '.repeat(padding)+response[i]
          rawData += paddedLine + '\n';
          i++
        }
        rawData += response[i] + '\n';
        i++
        j = i
      }
      // Append last line
      rawData += response[j] + '\n';

      this.openNewTabWithRawData(rawData)
    });
  }
  openNewTabWithRawData(rawData:string) {
    // Try to open a new window.
    const newWindow = window.open();

    // Check if the new window was successfully opened.
    if (newWindow) {
      const newDocument = newWindow.document;

      // Set the content of the new document to the raw data.
      newDocument.write('<pre>' + rawData + '</pre');

      // Make sure to close the document for proper rendering.
      newDocument.close();
    } else {
      // Handle the case where the new window couldn't be opened, e.g., show an error message.
      console.error('Failed to open a new window.');
    }
  }
  downloadTable(format: string) {
    this.errorMessage = ''
    if (this.tabulatedResults.length == 0){
      this.errorMessage = 'ERROR: No data found on hit table.'
    } else {
      
      this.inProgress = true

      if (format == 'xlsx'){
        this.generateCsv();
      }
    
      else if (format == 'pdf'){
        this.generatePDF()
      }
    }
    this.inProgress = false
  }
  generateCsv(){
    // Call the service to get tabulated file name without extension
    this.commandExecutionService.executeGetFileName(this.tabulatedResultPath).subscribe((data: any) => {
      this.tabulatedFileName = data.file_name;
      console.log(data);
      console.log("FILE NAME\n", this.tabulatedFileName);

      const columnOrder: (keyof TabResults)[] = [
        "blastdb",
        "qseqid",
        "sseqid",
        "pident",
        "length",
        "mismatch",
        "gapopen",
        "qstart",
        "qend",
        "sstart",
        "send",
        "evalue",
        "bitscore"
      ];
      // Create the worksheet data in the desired column order
      const worksheetData = this.tabulatedResults.map(result => {
        return columnOrder.map(column => result[column]);
      });

      const worksheet: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([columnOrder, ...worksheetData]);
      
      const workbook: XLSX.WorkBook = { Sheets: { 'HitsInfo': worksheet }, SheetNames: ['HitsInfo'] };
      
      var csv_name = this.tabulatedFileName + '.csv';
      console.log("CSV file name:\n", csv_name);
      XLSX.writeFile(workbook, csv_name);
    });
    
  }  
  generatePDF(){
    this.commandExecutionService.executeGetFileName(this.tabulatedResultPath).subscribe((data: any) => {
      this.tabulatedFileName = data.file_name;
      console.log(data);
      console.log("FILE NAME\n", this.tabulatedFileName);
      var prepare: any[] = [];
      this.tabulatedResults.forEach(e=>{
        var tempObj =[];
        tempObj.push(e.blastdb);
        tempObj.push(e.qseqid);
        tempObj.push(e.sseqid);
        tempObj.push( e.pident);
        tempObj.push( e.length);
        tempObj.push( e.mismatch);
        tempObj.push(e.gapopen);
        tempObj.push(e.qstart);
        tempObj.push(e.qend);
        tempObj.push(e.sstart);
        tempObj.push(e.send);
        tempObj.push(e.evalue);
        tempObj.push(e.bitscore);
        prepare.push(tempObj);
      });
      // Build PDF content
      const columns = [
        { header: 'BLASTdb', dataKey: 'blastdb' },
        { header: 'Query ID', dataKey: 'qseqid' },
        { header: 'Subject ID', dataKey: 'sseqid' },
        { header: '% Identity', dataKey: 'pident' },
        { header: 'Length', dataKey: 'length' },
        { header: 'Mismatches', dataKey: 'mismatch' },
        { header: 'Gap Opens', dataKey: 'gapopen' },
        { header: 'Query Start', dataKey: 'qstart' },
        { header: 'Query End', dataKey: 'qend' },
        { header: 'Subject Start', dataKey: 'sstart' },
        { header: 'Subject End', dataKey: 'send' },
        { header: 'E-Value', dataKey: 'evalue' },
        { header: 'Bit Score', dataKey: 'bitscore' },
      ]
      const doc = new jsPDF.default();
      (doc as any).autoTable({
        head: [['BLASTdb', 'Query ID', 'Subject ID', '% Identity', 'Length', 'Mismatches', 'Gap Opens', 'Query Start', 'Query End', 'Subject Start', 'Subject End', 'E-Value', 'Bit Score']],
        body: prepare,
        startY: 20, // Set the starting position from the top
        margin: { top: 0, right: 5, bottom: 0, left: 5 }, // Define margins
        styles: { fontSize: 10, cellPadding: 2, overflow: 'scale' }, // Adjust font size and cell padding
        columnStyles: {
            // Set cell width for the first column
            0: { cellWidth: 'wrap' },  
            1: { cellWidth: 'wrap' },
            2: { cellWidth: 'wrap' },  
            3: { cellWidth: 'wrap' },
            4: { cellWidth: 'wrap' },  
            5: { cellWidth: 'wrap' },
            6: { cellWidth: 'wrap' },  
            7: { cellWidth: 'wrap' },
            8: { cellWidth: 'wrap' },  
            9: { cellWidth: 'wrap' },
            10: { cellWidth: 'wrap' },  
            11: { cellWidth: 'wrap' },
            12: { cellWidth: 'wrap' },
            
        },
        showHead: 'firstPage', // Show the header on the first page
        showFoot: 'lastPage', // Show the footer on the last page
        pageBreak: 'auto', // Automatically break the table across pages
    });
    doc.save(this.tabulatedFileName + '.pdf');
        });
  }     
}

