// auth.service.ts
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, timeout } from 'rxjs';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  loggedIn = new BehaviorSubject<boolean>(false);

  get isLoggedIn() {
    return this.loggedIn.asObservable();
  }

  private apiUrl = 'http://127.0.0.1:5000'

  constructor(private http: HttpClient) {
    // Check for token on page load
    const storedToken = localStorage.getItem('authToken');
    if (storedToken) {
      this.loggedIn.next(true);
    }
  }


  login(username: string, password: string) {
    // Make a request to your backend for authentication
    return this.http.post<any>(`${this.apiUrl}/verify-login`, { username, password })
    .pipe(
    );
  }

  getUsername(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/get-username`);
  }

  checkUsername() {
    this.getUsername().subscribe(response => {
      console.log('Logged username:', response.username)
      if (!response.username) {
        this.logout();
      }
    }, error => {
      console.error('Error occurred while fetching username:', error);
    });
  }


  logout() {
    // Remove the token from localStorage
    localStorage.removeItem('authToken');

    // Notify subscribers that the user is logged out
    this.loggedIn.next(false);
  }

}
