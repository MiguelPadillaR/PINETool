import { Component } from '@angular/core';
import { AuthService } from 'src/app/backendServices/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent {
  username: string = '';
  password: string = '';
  informationMessage: string = '';
  errorMessage: string = '';
  successMessage: string = '';
  inProgress: Boolean = false;

  constructor(private authService: AuthService) { }

  login() {
    this.errorMessage = ''
    this.informationMessage = "Checking credentials..."
    if (!this.username) {
      this.informationMessage = ''
      this.errorMessage = "Please, provide username."
    }
    else if (!this.password) {
      this.informationMessage = ''
      this.errorMessage = "Please, provide password."
    }
    else {
      this.inProgress = true
      this.authService.login(this.username, this.password).subscribe(
        response => {
          console.log('Response:', response)
          console.log('Success:', response.success)
          console.log('Message:', response.message)
          if (response.success) {
            // Generate a secure token (for example, a JWT)
            const authToken = response.authToken;

            // Store the token in localStorage
            localStorage.setItem('authToken', response.authToken);

            // Notify subscribers that the user is logged in
            this.authService.loggedIn.next(true);

          }
          else {
            this.inProgress = false
            this.informationMessage = ''
            this.errorMessage = 'ERROR:\n' + response.message
            // Handle authentication failure
            console.error(this.errorMessage);
          }
        },
        (error) => {
          // Handle timeout error
          if (error.name === 'TimeoutError') {
            this.inProgress = false;
            this.informationMessage = "";
            this.errorMessage = 'ERROR: The login attempt timed out. Please wait some time before trying again or restart PINETool.';
            console.error('Timeout error:', error);
          }
          else if (error.name === '"HttpErrorResponse"') {
            this.inProgress = false;
            this.informationMessage = "";
            this.errorMessage = 'ERROR: Local server disconnected. Please restart server.';
            console.error('HttpErrorResponse:', error);
          }
          else {
            // Handle other errors
            console.error('Error during authentication:', error);
            this.inProgress = false;
            this.informationMessage = "";
            this.errorMessage = 'ERROR: ' + error.name + '\n' + error.message;
          }
        }
      );
    }
  }
}
