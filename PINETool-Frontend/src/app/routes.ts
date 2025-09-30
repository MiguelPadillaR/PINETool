import { Routes } from '@angular/router';
import { DatabasesComponent } from './blastComps/databases/databases.component';
import { BLASTComponent } from './blastComps/blast/blast.component';
import { ResultsComponent } from './blastComps/results/results.component';
import { HomeComponent } from './home/home.component';
import { CommandExecutionService } from './backendServices/command-execution.service';
import { UserGuideComponent } from './user-guide/user-guide.component';
import { ExtractionComponent } from './blastComps/extraction/extraction.component';
import { OrfFinderComponent } from './blastComps/orf-finder/orf-finder.component';

const appRoutes: Routes = [
    {
        path: '',
        component: HomeComponent,
        title: 'PINETool'
    },
    {
        path: 'blast',
        component: BLASTComponent,
        title: 'BLAST'
    },
    {
        path: 'db',
        component: DatabasesComponent,
        title: 'BLASTdb'
    },
    {
        path: 'results',
        component: ResultsComponent,
        title: 'BLAST results'
    },
    {
        path: 'orf-finder',
        component: OrfFinderComponent,
        title: 'ORF finder'
    },
    {
        path: 'extraction',
        component: ExtractionComponent,
        title: 'Extraction'
    },
    {
        path: 'user-guide',
        component: UserGuideComponent,
        title: 'User guide'
    },
    {
        path: 'execute-command',
        component: CommandExecutionService,
        title: 'Command execution'
    }

];

export default appRoutes;