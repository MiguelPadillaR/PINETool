
# PINETool
The Picasso Integrated-Network Expression Tool is the author's final degree project commissioned by the [Molecular Biology and Biotechnology (BIO-114) research group)](https://fmp.uma.es) research group at Universidad de Málaga. It uses the NCBI CLI and the SCBI's supercomputer, Picasso.

## Table of Contents

1. [Features](#features)
2. [Requirements](#requirements)
3. [Setup](#setup)
    - [Automatically: Local system and Picasso](#automatically-local-system-and-picasso)
    - [Manually: Local system](#manually-local-system)
    - [Manually: Picasso](#manually-picasso)
4. [Quickstart](#quickstart)
    - [Automatically](#automatically)
    - [Manually](#manually)
5. [References and Credits](#references-and-credits)
6. [Ownership and License](#ownership-and-license)
7. [How to Cite PINETool](#how-to-cite-pinetool)
8. [Questions](#questions)

## Features:
- **BLAST database creation and management:** Allows the user to create a BLAST nucleotide/protein database from a FASTA file. Users can use the database list on the Local databases tab to get a brief summary of the database (date and time of creation, number of sequences etc...).
- **BLAST search:** Allows the user to perform a BLAST search against any of the local BLAST databases by pasting a sequence or uploading a file.   
- **BLAST results display and management:** Allows the user to see the results of BLAST queries made. It comes with a history of the last 10 searches and their information. THe user can visualize and download the information on the local system for all of the hits at once or selecting some in various formats. It also displays alignment information.
- **BLAST database sequence extraction:** Allows the user to retrieve any entry from a BLAST database. It can extract the whole sequence of just a fragment of it using indices.

## Requirements
- Access to both its submodule repositories (_PINETool-Frontend_ and _PINETool-Backend_).
- An updated version of Python (at least Python 3). Check https://www.python.org/downloads/ for the latest release.
- Angular CLI installed. Run `npm install -g @angular/cli` or look up to their webpage for more info (https://angular.io/cli).
- Valid SSH credentials for the Supercomputing and Bioinnovation center's Picasso (see reference below for more information).
- Internet access.

**NOTE:** We recommend Windows users to use Windows Subsystem for Linux (wsl) for the command prompts.

## Setup
Before you setup PINETool for your local system, **verify you have access to Picasso and have valid SSH credentials.** Otherwise, the tool won't work. since you are required to use your SSH credentials on the app's login.
- Open up a command console and navigate to where you want to install PINETool (`cd path/to/directory`). Once there, you will have to clone the repository and initialize the submodules.
1. **Download:**
   - `git clone https://github.com/m-padilla-uma/PINETool.git`

3. **Navigate to PINETool's directory:**
   - `cd PINETool`

4.  **Submodule initialization:**
   - `git submodule update --init`

### Automatically: Local system and Picasso
- Check what system are you using and just run the `install-*yourOSname*.sh` file. This will generate all necessary folders and files fire up the browser for PINETool to display. Check the installation process since it will ask you for your Picasso username once and for your password twice.

### Manually: Local system
- From PINETool's root directory, run the following commands and make sure you respond to the intallation prompts when they show up:
1. **Prepare frontend:** 
   - `cd PINETool-Frontend && npm install`

2. **Prepare backend:**
    - `cd ../PINETool-Backend && python3 -m venv venv`

   - **For Windows users:**
      - `venv\Scripts\activate`

   - **For Linux/MacOS users:**
      - `source venv/bin/activate`

3. **Install all packages and dependencies:**
      - `pip install -r requirements.txt`

NOTE: If you have any installing issues related to FLASK or CORS, consider installing them separately like this:

`pip install flask`

`pip install cors`

- For more information, please refer to the README on each submodule for proper setup and execution.

### Manually: Picasso
- You will need to create all necessary folders inside your Picasso session manually. For that you will need to:
1. **Have PINETool repository and submodules cloned in your local system.** (see [Setup](#setup))

2. Open up a command console window and **navigate to PINETool's root folder ('cd local/path/to/PINETool')**. Once there, you must **upload the 'scripts' folder and its content to Picasso using the SFTP**:
   - `scp -r scripts username@picasso.scbi.uma.es:scripts`

3. **Log into Picasso using your SSH credentials:**
   - `ssh username@picasso.scbi.uma.es`

4. Now, you can either **run `sh scripts/create_picasso_folders.sh`**  or copy and paste its contents onto the console command and run it. It should be located in your user root directory and will generate all necessary directories and files for PINETool to use.

## Quickstart
### Automatically
- Just execute the `init-*yourOSname*.sh` file and check the browser for PINETool to display.
### Manually
1. **Run frontend:** Open up a new command console window to the `PINETool-Frontend` directory and run:
   - `ng serve`
3. **Run backend:** Open up a new command console window to the `PINETool-Backend` directory and run:
   - `python3 server.py`
- Please refer to the README on each submodule for proper setup and execution

## References and credits
The whole PINETool project is based on the BLAST algorithm for genetic sequences:

* *BLAST+: architecture and applications. C. Camacho et al. BMC Bioinformatics 2009, 10:421. https://doi.org/10.1186/1471-2105-10-421*

This project uses tools from the National Center for Biotehcnology Institute's Command Line Interface (NCBI CLI):

* *BLAST® Command Line Applications User Manual [Internet]. Bethesda (MD): National Center for Biotechnology Information (US); 2008-. Contributors*

The author would like to express inmense gratitude to the Supercomputing and Bioinnovation center for their contribution by alloting Picasso's resources to our project and helping with the integration when needed.

* SCBI's website: https://www.scbi.uma.es/site/

PINETool also integrates access to a cloud service provided by SequenceServer:
* *SequenceServer: a modern graphical user interface for custom BLAST databases. Priyam, A. et al. Molecular Biology and Evolution, 2019, 36(12), pp.2922-2924. https://doi.org/10.1093/molbev/msz185*

## Ownership and License  
This software was developed with funding from **Molecular Biology and Biotechnology (BIO-114) research group Universidad de Málaga** and is the intellectual property of the group.  
It is licensed under **AGPLv3**, meaning its code is free to use and modify under its terms.  

⚠️ **IMPORTANT**:  
- This repository is published for academic and transparency purposes.  
- For any commercial use or distribution, please contact **Francisco. M Cánovas Ramos canovas@uma.es**.  

### Copyright and Software Property
```
Copyright (C) 2023 Molecular Biology and Biotechnology (BIO-114) research group Universidad de Málaga

This software was developed with funding from the BIO-114 research group.
The software is distributed under the GNU Affero General Public License v3 (AGPLv3), meaning it can be used and modified under the terms of this license.

However, the intellectual property of this software belongs to BIO-114 research group.  
For commercial use or any inquiries regarding rights, please contact the group's Principal Investigator here:

- Francisco. M Cánovas Ramos canovas@uma.es
```

## How to Cite PINETool

If you use **PINETool** in your research or projects, please cite it appropriately. Prior authorization from the **Molecular Biology and Biotechnology (BIO-114) research group at Universidad de Málaga** is required for any use of PINETool. For inquiries, contact **canovas@uma.es**.  

#### **APA Format**  
> Padilla-Romo, M. L. Navas-Delgado, I. Ávila-Sáez, C., 2023 . *PINETool: The Picasso Integrated-Network Expression Tool*. Molecular Biology and Biotechnology (BIO-114) research group, Universidad de Málaga.  

#### **IEEE Format**  
> Padilla-Romo, M. L. Navas-Delgado, I. Ávila-Sáez, C., "*PINETool: The Picasso Integrated-Network Expression Tool*," Molecular Biology and Biotechnology (BIO-114) research group, Universidad de Málaga, 2023.  

#### **BibTeX Format**  
```bibtex
@misc{PINETool,
  author = {Padilla-Romo, M. L. Navas-Delgado, I. Ávila-Sáez, C.},
  title = {PINETool: The Picasso Integrated-Network Expression Tool},
  year = {2023},
  institution = {Molecular Biology and Biotechnology (BIO-114) research group, Universidad de Málaga},
  note = {Prior authorization required for use. Contact: canovas@uma.es}
}
```
#### MLA Format
> Padilla-Romo, M. L. Navas-Delgado, I. Ávila-Sáez, C., PINETool: The Picasso Integrated-Network Expression Tool. Molecular Biology and Biotechnology (BIO-114) research group, Universidad de Málaga, 2023.

#### Chicago Format
> Padilla-Romo, M. L. Navas-Delgado, I. Ávila-Sáez, C., PINETool: The Picasso Integrated-Network Expression Tool. Molecular Biology and Biotechnology (BIO-114) research group, Universidad de Málaga, 2023.

⚠️ Note: PINETool requires prior authorization for use. Please contact **canovas@uma.es** for permission and further details.

## Questions
If you have any coding/programming questions, feel free to reach out!

- Miguel


