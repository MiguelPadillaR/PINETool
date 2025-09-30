# PINETool Backend
This repository contains all necessary files to setup, customize and execute all backend functions for the PINETool project (see main repository, [PINETool](https://github.com/m-padilla-uma/PINETool.git)).

The following installation instructions describe the manual way to setup the local server. For the "easy" way, please check the main repository's README.

# Requirements
* You will need an updated version of Python (at least Python 3). Check https://www.python.org/downloads/ for the latest release.

# Setup
In order to build the server, create a Virtual Environment and install all dependencies in the `requirements.txt` file provided.

You will need to open a command console (Shell/Terminal on Linux/MacOS, Command Prompt on Windows) on the root folder. You can do that by:

* Open it up and using the `cd path/to/PINETool-Backend-GIT`
* *Shift + Right click* on the PineToolBackend-GIT folder-> *Open with Terminal/Shell/Command Prompt...*

## Commands:
Once you're in the root folder, type the following commands into your command console:

`python3 -m venv venv`

***For Linux/Mac users:*** `source venv/bin/activate`

***For Windows users:*** `venv\Scripts\activate`

Once activated, install dependencies:

`pip install -r requirements.txt`

If you have any issues related to FLASK or CORS, consider installing them separately like this:

`pip install flask`

`pip install cors`

Make sure to follow all suggestions provided by the console prompts if you need it.

## Startup:
If everything is OK, you can now run the backend from the IDE you're using or directly from the command console by typing:

`python3 server.py`

The server will remain operative unless a critical error occurs or is manually shut  down.

Remember you also need to install and activate the frontend part of the tool ([PINEToolFrontend-GIT](https://github.com/m-padilla-uma/PineToolFrontend-GIT)) in order to use the tool.
