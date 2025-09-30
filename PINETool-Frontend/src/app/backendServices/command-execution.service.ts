// src/app/command-execution.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { timeout } from 'rxjs/operators';


@Injectable({
  providedIn: 'root',
})
export class CommandExecutionService {
  private apiUrl = 'http://127.0.0.1:5000'
  constructor(private http: HttpClient) {}

  executeRequest(url: string, requestData: any, headers: HttpHeaders, timeoutValue: number): Observable<any> {
    return new Observable(observer => {
      const request = this.http.post<any>(url, JSON.stringify(requestData), { headers }).subscribe(
        response => {
          observer.next(response);
          observer.complete();
        },
        error => {
          observer.error(error);
        }
      );

      // Set timeout
      const timeoutId = setTimeout(() => {
        clearTimeout(timeoutId);
        request.unsubscribe(); // Cancel the request
        observer.error("REQUEST TIMEOUT.\nAny process taking more than 25 minutes is automatically shut down by Picasso's remote servers. Try using external services or sending the request directly using 'Picasso’s instructions guide, 2.1 How to send a job'.\n(https://www.scbi.uma.es/downloads/instrucciones_uso_picasso.pdf)"); 
      }, timeoutValue);

      // Cleanup
      return () => {
        clearTimeout(timeoutId);
        request.unsubscribe();
      };
    }).pipe(
      timeout(timeoutValue), // Apply timeout to the observable
      catchError((error: any) => {
        console.error('Error:', error); // Log any errors that occur
        return throwError(error); // Rethrow the error to propagate it
      })
    );
  }

  uploadBlastFile(formData: FormData): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/upload-blast-file`, formData)
      .pipe(
        catchError((error: any) => {
          console.error('Error:', error); // Log any errors that occur
          return (error); // Rethrow the error to propagate it
        })
      );
  }
  
  executeBLAST(requestData: any): Observable<any> {
    const headers = new HttpHeaders().set('Content-Type', 'application/json');
    const timeoutValue = 1500000; // 25 min in ms
    return this.executeRequest(`${this.apiUrl}/run-blast`, requestData, headers, timeoutValue)
  }
  uploadDbFile(formData: FormData): Observable<any> {
    const headers = new HttpHeaders().set('Content-Type', 'application/json');
    const timeoutValue = 15000000; // 25 min in ms
    console.log('Passing:', formData)
    return this.http.post<any>(`${this.apiUrl}/upload-db-file`, formData)
      .pipe(
        catchError((error: any) => {
          console.error('Error:', error); // Log any errors that occur
          return (error); // Rethrow the error to propagate it
        })
      );
  }
  executeCreateBLASTdb(requestData: any): Observable<any> {
    const headers = new HttpHeaders().set('Content-Type', 'application/json');
    const timeoutValue = 15000000; // 25 min in ms
    return this.executeRequest(`${this.apiUrl}/create-blastdb`, requestData, headers, timeoutValue)
  }
  executeDeleteBLASTdb(dbName: string): Observable<any> {
    const headers = new HttpHeaders().set('Content-Type', 'application/json');
    return this.http.post<any>(`${this.apiUrl}/delete-blastdb`, JSON.stringify({'db_name':dbName}), { headers })
      .pipe(
        catchError((error: any) => {
          console.error('Error:', error); // Log any errors that occur
          return (error); // Rethrow the error to propagate it
        })
      );
  }
  executeGetDatabases(selectedDatabase: string): Observable<any> {
    const params = new HttpParams().set('selected_database', selectedDatabase);
    return this.http.get<any>(`${this.apiUrl}/get-databases`, { params }).pipe(
      catchError((error: any) => {
        console.error('Error:', error); // Log any errors that occur
        return (error); // Rethrow the error to propagate it
      })
    );
  }
  executeGetBLASTdbInfo(requestData: any): Observable<any> {
    const headers = new HttpHeaders().set('Content-Type', 'application/json');
    return this.http.post<any>(`${this.apiUrl}/get-database-info`, JSON.stringify(requestData), { headers })
      .pipe(
        catchError((error: any) => {
          console.error('Error:', error); // Log any errors that occur
          return (error); // Rethrow the error to propagate it
        })
      );
  }
  executeGetResultFiles(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/get-results`)
      .pipe(
        catchError((error: any) => {
          console.error('Error:', error); // Log any errors that occur
          return (error); // Rethrow the error to propagate it
        })
      );
  }
  executeParseTabFile(filePath : string): Observable<any> {
    const headers = new HttpHeaders().set('Content-Type', 'application/json');
    return this.http.post<any>(`${this.apiUrl}/parse-tab-file`, JSON.stringify({filePath}), { headers })
      .pipe(
        catchError((error: any) => {
          console.error('Error:', error); // Log any errors that occur
          return (error); // Rethrow the error to propagate it
        })
      );
  }
  executeDisplayAlignments(filePath : string): Observable<any> {
    const headers = new HttpHeaders().set('Content-Type', 'application/json');
    return this.http.post<any>(`${this.apiUrl}/display-alignments`, JSON.stringify({'selected_alignment_path':filePath}), { headers })
      .pipe(
        catchError((error: any) => {
          console.error('Error:', error); // Log any errors that occur
          return (error); // Rethrow the error to propagate it
        })
      );
  }
  executeGetFileName(filePath : string): Observable<any> {
    const headers = new HttpHeaders().set('Content-Type', 'application/json');
    return this.http.post<any>(`${this.apiUrl}/get-file-name`, JSON.stringify({'file_name':filePath}), { headers })
      .pipe(
        catchError((error: any) => {
          console.error('Error:', error); // Log any errors that occur
          return (error); // Rethrow the error to propagate it
        })
      );
  }
  executeGetFastaHit(requestData : any): Observable<any> {
    const headers = new HttpHeaders().set('Content-Type', 'application/json');
    return this.http.post<any>(`${this.apiUrl}/get-fasta-hit`, JSON.stringify({requestData}), { headers })
      .pipe(
        catchError((error: any) => {
          console.error('Error:', error); // Log any errors that occur
          return (error); // Rethrow the error to propagate it
        })
      );
  }
  findOrfs(requestData : any): Observable<any> {
    const headers = new HttpHeaders().set('Content-Type', 'application/json');
    const timeoutValue = 15000000; // 25 min in ms
    return this.executeRequest(`${this.apiUrl}/find-orfs`, requestData, headers, timeoutValue)
  }

  executeGetExtraction(requestData : any): Observable<any> {
    const headers = new HttpHeaders().set('Content-Type', 'application/json');
    const timeoutValue = 15000000; // 25 min in ms
    return this.executeRequest(`${this.apiUrl}/get-extraction`, requestData, headers, timeoutValue)
  }

  // AUX FUNCTIONS

  loadDatabases(selectedDatabase: string): Observable<any> {
    // Use the selectedDatabase parameter to customize the request URL
    const url = `${this.apiUrl}/get-databases?selected_database=${selectedDatabase}`;

    return this.http.get<any>(url).pipe(
      catchError((error: any) => {
        console.error('Error:', error); // Log any errors that occur
        return (error); // Rethrow the error to propagate it
      })
    );
  }

     
}