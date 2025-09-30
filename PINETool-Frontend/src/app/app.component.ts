// app.component.ts
import { Component } from '@angular/core';
import { AuthService } from './backendServices/auth.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent {
  title: any;
  username: string = ''
  errorMessage: string = '';
  firstInit: boolean = true


  constructor(public authService: AuthService) { }
  ngOnInit() {
    /* UNCOMMENT WHEN DONDE MODIFIYING
    if(this.firstInit) {
      this.logout()  
      this.firstInit = false
    } */
    // Subscribe to authentication status changes
    this.authService.isLoggedIn.subscribe((loggedIn) => {
      if (loggedIn) {
        // If the user is logged in, fetch and update the username
        this.authService.getUsername().subscribe(
          (response: any) => {
            console.log(response);
            this.username = response.username;
            this.errorMessage = ''
          },
          (error: any) => {
            console.error(error);
            this
          }
        );
      } else {
        // If the user is logged out, reset the username
        this.username = '';
      }
    });
  }

  checkUsername() {
    this.authService.getUsername().subscribe(response => {
      console.log('Logged username:', response.username)
      if (!response.username) {
        this.errorMessage = 'ERROR:\nServer execution interrupted. Please restart PINETool and log in again.'
        console.error(this.errorMessage);
        this.logout();
      }
    }, error => {
      console.error('Error occurred while fetching username:', error);
      // You may want to handle errors here, e.g., show a message to the user
    });
  }

  logout() {
    this.authService.logout();
  }
}
