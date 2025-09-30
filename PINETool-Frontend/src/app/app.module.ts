import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';

import { AppComponent } from './app.component';
import { HomeComponent } from './home/home.component';
import { BLASTComponent } from './blastComps/blast/blast.component';
import { DatabasesComponent } from './blastComps/databases/databases.component';
import { DatabaseListComponent } from "./blastComps/database-list/database-list.component";
import { ResultsComponent } from './blastComps/results/results.component';
import { ExtractionComponent } from './blastComps/extraction/extraction.component';
import { UserGuideComponent } from './user-guide/user-guide.component';

import { RouterLink, RouterModule } from '@angular/router';
import appRoutes from './routes';
import { HttpClientModule } from '@angular/common/http';

import { FormsModule } from '@angular/forms';

import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { CollapseModule } from 'ngx-bootstrap/collapse';
import { AccordionModule } from 'ngx-bootstrap/accordion';
import { TabsModule } from 'ngx-bootstrap/tabs';
import { AlertModule } from 'ngx-bootstrap/alert';
import { ProgressBarModule } from 'primeng/progressbar';
import { LoginComponent } from './login/login/login.component';
import { OrfFinderComponent } from './blastComps/orf-finder/orf-finder.component';


@NgModule({
    declarations: [
        AppComponent,
        BLASTComponent,
        LoginComponent,
        ExtractionComponent,
        UserGuideComponent,
        OrfFinderComponent,
    ],
    providers: [],
    bootstrap: [AppComponent],
    imports: [
        BrowserModule,
        BrowserAnimationsModule,
        HomeComponent,
        DatabasesComponent,
        DatabaseListComponent,
        ResultsComponent,
        RouterModule.forRoot(appRoutes),
        RouterLink,
        HttpClientModule,
        FormsModule,
        CollapseModule.forRoot(),
        AccordionModule.forRoot(),
        TabsModule.forRoot(),
        AlertModule.forRoot(),
        ProgressBarModule
    ]
})
export class AppModule { }
