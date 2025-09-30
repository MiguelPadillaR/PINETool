import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CommandExecutionService } from 'src/app/backendServices/command-execution.service';
import { AccordionModule } from 'ngx-bootstrap/accordion';


@Component({
  selector: 'app-blast-history',
  standalone: true,
  imports: [
    CommonModule,
    AccordionModule,],
  templateUrl: 'blast-history.component.html',
  styleUrls: ['./blast-history.component.css']
})
export class BlastHistoryComponent {
  @Input() blastHistory: string[] | undefined;
  @Output() fileSelected = new EventEmitter<{ fileName: string, tabFile: string; aliFile: string }>();

  constructor(private commandExecutionService: CommandExecutionService) { }

  ngOnInit() {
    this.commandExecutionService.executeGetResultFiles().subscribe((data: any) => {
      this.blastHistory = data.history;
      console.log(data.message);
      console.log("BLAST History", this.blastHistory);
    });
  }
  onFileSelected(file_name: string, file_tab: string, file_ali: string) {
    const name = file_name
    if (file_tab.includes('tab_hits')) {
      var tab_file = file_tab
      var ali_file = file_ali;
    }
    else {
      var tab_file = file_ali
      var ali_file = file_tab;
    }
    console.log("Sending:\n", file_tab, "\n", file_ali)
    this.fileSelected.emit({ fileName: name, tabFile: tab_file, aliFile: ali_file });
  }

}
