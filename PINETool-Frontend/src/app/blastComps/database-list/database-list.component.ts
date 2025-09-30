import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CommandExecutionService } from 'src/app/backendServices/command-execution.service';
import { FormsModule } from '@angular/forms';


@Component({
  selector: 'app-database-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: "database-list.component.html",
  styleUrls: ['./database-list.component.css']
})


export class DatabaseListComponent implements OnInit {
  databases: { db_name: string, db_path: string, db_type: string, selected: boolean }[] = [];
  selectedDatabase: string = 'local'; // Default selected database
  selectedDatabases = this.databases.filter(db => db.selected);

  @Output() selectedDatabaseChange = new EventEmitter<string>();

  constructor(
    private commandExecutionService: CommandExecutionService,
  ) { }

  ngOnInit() {
    //Get all databases list (names, paths and types)
    this.commandExecutionService.loadDatabases(this.selectedDatabase).subscribe((data: any) => {
      this.databases = data.databases;
    });
  }

  selectDatabase(dbName: string) {
    this.selectedDatabase = dbName
    this.selectedDatabaseChange.emit(this.selectedDatabase);
  }
}
