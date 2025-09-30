# PINETool Frontend
This repository contains all necessary files to setup, customize and execute all frontend functions for the PINETool project (see main repository, [PINETool](https://github.com/m-padilla-uma/PINETool.git)).

The following installation instructions describe the manual way to setup the local server. For the "easy" way, please check the main repository's README.

## Requirements
* You will need Angular CLI to run the frontend (see [Angular installation and information](##-Angular-installation) below).

## Setup
For GUI setup and initialization, follow the instructions on [Angular installation](##-Angular-installation) and [Angular deployment](##-Angular-deployment). 

Basically, go to the frontend root folder and run these commands:

`npm install -g @angular/cli`

`ng serve`

Make sure Angular default port (`http://localhost:4200/`) is not in use by anything else.

Open the address on your browser and the interface will display.

Remember you also need to install and activate the backend part of the tool ([PINEToolBackend-GIT](https://github.com/m-padilla-uma/PineToolBackend-GIT)) in order to use it.


## Angular installation

This project was generated with [Angular CLI](https://github.com/angular/angular-cli) version 16.2.1.

### Setup
To install the Angular CLI, open a terminal window and run the following command:

`npm install -g @angular/cli`

To install node packagees (in case you need them) use `npm install`.

## Angular deployment
### Development server

Run `ng serve` for a dev server. Navigate to `http://localhost:4200/`. The application will automatically reload if you change any of the source files.

## Angular additional information
### Code scaffolding

Run `ng generate component component-name` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module`.

### Build

Run `ng build` to build the project. The build artifacts will be stored in the `dist/` directory.

### Running unit tests

Run `ng test` to execute the unit tests via [Karma](https://karma-runner.github.io).

### Running end-to-end tests

Run `ng e2e` to execute the end-to-end tests via a platform of your choice. To use this command, you need to first add a package that implements end-to-end testing capabilities.

### Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI Overview and Command Reference](https://angular.io/cli) page.
