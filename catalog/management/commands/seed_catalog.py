from django.core.management.base import BaseCommand
from catalog.models import DeveloperTool, LearningPath, LearningPathItem, OsSetupGuide


TOOLS_DATA = [
    {
        'slug': 'python',
        'monogram': 'Py',
        'name': 'Python',
        'category': 'Programming Languages',
        'origin_cli': True,
        'tagline': 'Readable, versatile language for scripting, data, and CS coursework.',
        'description': (
            'Python is widely used for introductory computer science, automation, Django web '
            'backends, and machine learning. Its clean syntax lets beginners focus on '
            'problem-solving instead of boilerplate.'
        ),
        'accent_color': '#221914',
        'download_url': 'https://www.python.org/downloads/',
        'download_display': 'python.org/downloads/',
        'docs_url': 'https://docs.python.org/3/',
        'docs_display': 'docs.python.org/3/',
        'tutorial_url': 'https://docs.python.org/3/tutorial/',
        'tutorial_display': 'docs.python.org/3/tutorial/',
        'verify_command': 'python --version',
        'expected_output': 'Python 3.13.x',
        'setup_time_minutes': 5,
        'common_pitfalls': [
            'On Windows, check "Add python.exe to PATH" on the first installer screen so python works in PowerShell.',
            'On macOS and Linux, use python3 if python points to a missing legacy binary.',
        ],
        'os_guides': {
            'macos': {
                'method': 'Official macOS Installer or Homebrew',
                'install_command': 'brew install python',
                'steps': [
                    'Download the universal macOS installer from python.org/downloads/ or run the Homebrew command.',
                    'Open a fresh Terminal window so your updated PATH takes effect.',
                    'Note that macOS often maps the command to python3 rather than python.',
                ],
                'verify_command': 'python3 --version',
                'expected_output': 'Python 3.13.2',
            },
            'windows': {
                'method': 'Official Windows Installer (.exe)',
                'install_command': 'winget install Python.Python.3.13',
                'steps': [
                    'Run the installer from python.org/downloads/ (or install via winget).',
                    'Important: Check the box labeled "Add python.exe to PATH" on the very first screen.',
                    'Open Command Prompt or PowerShell and run the verification command.',
                ],
                'verify_command': 'python --version',
                'expected_output': 'Python 3.13.2',
            },
            'linux': {
                'method': 'Distribution Package Manager (apt / dnf)',
                'install_command': 'sudo apt update && sudo apt install -y python3 python3-pip python3-venv',
                'steps': [
                    'Most Linux distributions include Python 3; ensure pip and venv are installed for Django projects.',
                    'Run the apt command (or dnf install python3 on Fedora) in your terminal.',
                    'Confirm both the interpreter and pip package manager respond.',
                ],
                'verify_command': 'python3 --version',
                'expected_output': 'Python 3.11+',
            },
        },
    },
    {
        'slug': 'ruby',
        'monogram': 'Rb',
        'name': 'Ruby',
        'category': 'Programming Languages',
        'origin_cli': True,
        'tagline': 'Expressive object-oriented language that inspired the original Ruby Café.',
        'description': (
            'Designed for programmer happiness, Ruby powers clean CLI prototypes, automation '
            'scripts, and Rails web applications. Developer Café originally began as a UIC CS 341 '
            'Ruby CLI project.'
        ),
        'accent_color': '#7A2E2A',
        'download_url': 'https://www.ruby-lang.org/en/downloads/',
        'download_display': 'ruby-lang.org/en/downloads/',
        'docs_url': 'https://ruby-doc.org/',
        'docs_display': 'ruby-doc.org/',
        'tutorial_url': 'https://www.ruby-lang.org/en/documentation/quickstart/',
        'tutorial_display': 'ruby-lang.org/.../quickstart/',
        'verify_command': 'ruby -v',
        'expected_output': 'ruby 3.3.x',
        'setup_time_minutes': 7,
        'common_pitfalls': [
            'macOS ships an older system Ruby that requires sudo for gems—install via Homebrew or rbenv instead.',
        ],
        'os_guides': {
            'macos': {
                'method': 'Homebrew (recommended over system Ruby)',
                'install_command': 'brew install ruby',
                'steps': [
                    'Avoid relying on the older Ruby bundled with macOS; install a modern version with Homebrew.',
                    'Add Homebrew Ruby to your ~/.zshrc PATH as printed at the end of installation.',
                    'Restart your terminal session and verify the active Ruby version.',
                ],
                'verify_command': 'ruby -v',
                'expected_output': 'ruby 3.3.6',
            },
            'windows': {
                'method': 'RubyInstaller for Windows',
                'install_command': 'winget install RubyInstallerTeam.RubyWithDevKit.3.3',
                'steps': [
                    'Download Ruby+Devkit from rubyinstaller.org or install via winget.',
                    'Keep the default option to run "ridk install" at the end for native gem support.',
                    'Open a new terminal and verify ruby -v.',
                ],
                'verify_command': 'ruby -v',
                'expected_output': 'ruby 3.3.6 (x64-mingw-ucrt)',
            },
            'linux': {
                'method': 'Package Manager or rbenv',
                'install_command': 'sudo apt update && sudo apt install -y ruby-full',
                'steps': [
                    'Install ruby-full via apt for quick coursework, or use rbenv if managing multiple versions.',
                    'Confirm both ruby and gem are available in your shell.',
                ],
                'verify_command': 'ruby -v',
                'expected_output': 'ruby 3.2+',
            },
        },
    },
    {
        'slug': 'git',
        'monogram': 'Gt',
        'name': 'Git',
        'category': 'Version Control',
        'origin_cli': True,
        'tagline': 'Distributed version control for tracking code history and collaborating.',
        'description': (
            'Git lets you snapshot changes, experiment safely on branches, and collaborate with '
            'teammates on GitHub or GitLab. Every modern engineering workflow starts with Git '
            'configured.'
        ),
        'accent_color': '#9E4226',
        'download_url': 'https://git-scm.com/downloads',
        'download_display': 'git-scm.com/downloads',
        'docs_url': 'https://git-scm.com/doc',
        'docs_display': 'git-scm.com/doc',
        'tutorial_url': 'https://git-scm.com/book/en/v2',
        'tutorial_display': 'git-scm.com/book/en/v2',
        'verify_command': 'git --version',
        'expected_output': 'git version 2.47.x',
        'setup_time_minutes': 4,
        'common_pitfalls': [
            'Remember to set user.name and user.email before your first commit, otherwise Git prompts an identity error.',
        ],
        'os_guides': {
            'macos': {
                'method': 'Xcode Command Line Tools or Homebrew',
                'install_command': 'xcode-select --install',
                'steps': [
                    'Run xcode-select --install in Terminal (or brew install git for the newest release).',
                    'Set your commit identity with git config --global user.name and user.email.',
                    'Verify Git responds with its version number.',
                ],
                'verify_command': 'git --version',
                'expected_output': 'git version 2.47.1',
            },
            'windows': {
                'method': 'Git for Windows (includes Git Bash)',
                'install_command': 'winget install Git.Git',
                'steps': [
                    'Download Git for Windows from git-scm.com/downloads or run winget.',
                    'Accept defaults (choosing VS Code as your default editor if installed).',
                    'Verify in PowerShell or Git Bash, then configure user.name and user.email.',
                ],
                'verify_command': 'git --version',
                'expected_output': 'git version 2.47.1.windows.1',
            },
            'linux': {
                'method': 'System Package Manager',
                'install_command': 'sudo apt update && sudo apt install -y git',
                'steps': [
                    'Install Git using your distribution package manager.',
                    'Set your global identity with git config --global user.name "Your Name".',
                ],
                'verify_command': 'git --version',
                'expected_output': 'git version 2.43+',
            },
        },
    },
    {
        'slug': 'vscode',
        'monogram': 'Vs',
        'name': 'VS Code',
        'category': 'Code Editors',
        'origin_cli': True,
        'tagline': 'Lightweight, extensible code editor with integrated terminal and debugging.',
        'description': (
            'Visual Studio Code combines fast file editing with syntax highlighting, IntelliSense '
            'autocomplete, built-in Git tools, and an integrated terminal across Windows, macOS, '
            'and Linux.'
        ),
        'accent_color': '#1D4E7A',
        'download_url': 'https://code.visualstudio.com/download',
        'download_display': 'code.visualstudio.com/download',
        'docs_url': 'https://code.visualstudio.com/docs',
        'docs_display': 'code.visualstudio.com/docs',
        'tutorial_url': 'https://code.visualstudio.com/docs/getstarted/introvideos',
        'tutorial_display': 'code.visualstudio.com/.../introvideos',
        'verify_command': 'code --version',
        'expected_output': '1.96.x',
        'setup_time_minutes': 5,
        'common_pitfalls': [
            'On macOS, enable the "code" terminal command via Cmd+Shift+P -> "Shell Command: Install code command in PATH".',
        ],
        'os_guides': {
            'macos': {
                'method': 'macOS Universal Zip + Shell Command',
                'install_command': 'brew install --cask visual-studio-code',
                'steps': [
                    'Download VS Code and drag Visual Studio Code.app into your Applications folder.',
                    'Open VS Code, press Cmd+Shift+P, and run "Shell Command: Install \'code\' command in PATH".',
                    'Open Terminal and test code --version.',
                ],
                'verify_command': 'code --version',
                'expected_output': '1.96.2 (x64/arm64)',
            },
            'windows': {
                'method': 'Windows User Installer',
                'install_command': 'winget install Microsoft.VisualStudioCode',
                'steps': [
                    'Run the installer from code.visualstudio.com/download.',
                    'Check "Add to PATH" and "Open with Code" context menu options during setup.',
                    'Open a new terminal and run code --version.',
                ],
                'verify_command': 'code --version',
                'expected_output': '1.96.2',
            },
            'linux': {
                'method': 'Official .deb / .rpm Package or Snap',
                'install_command': 'sudo snap install code --classic',
                'steps': [
                    'Download the .deb or .rpm package from code.visualstudio.com/download or install via snap.',
                    'Verify the code binary is available from your shell.',
                ],
                'verify_command': 'code --version',
                'expected_output': '1.96.2',
            },
        },
    },
    {
        'slug': 'django',
        'monogram': 'Dj',
        'name': 'Django',
        'category': 'Runtimes & Containers',
        'origin_cli': False,
        'tagline': 'Batteries-included Python web framework for rapid, clean web apps.',
        'description': (
            'Django gives Python developers an ORM, URL router, HTML template engine, admin '
            'interface, and built-in security out of the box—powering Developer Café itself.'
        ),
        'accent_color': '#4A3428',
        'download_url': 'https://www.djangoproject.com/download/',
        'download_display': 'djangoproject.com/download/',
        'docs_url': 'https://docs.djangoproject.com/en/stable/',
        'docs_display': 'docs.djangoproject.com/',
        'tutorial_url': 'https://docs.djangoproject.com/en/stable/intro/tutorial01/',
        'tutorial_display': 'docs.djangoproject.com/.../tutorial01/',
        'verify_command': 'python -m django --version',
        'expected_output': '5.1.x',
        'setup_time_minutes': 6,
        'common_pitfalls': [
            'Always create and activate a Python virtual environment (.venv) before running pip install django.',
        ],
        'os_guides': {
            'macos': {
                'method': 'Python venv + pip',
                'install_command': 'python3 -m venv .venv && source .venv/bin/activate && pip install django',
                'steps': [
                    'Create a virtual environment inside your project folder.',
                    'Activate it with source .venv/bin/activate and install Django with pip.',
                    'Verify Django responds with its version number.',
                ],
                'verify_command': 'python -m django --version',
                'expected_output': '5.1.15',
            },
            'windows': {
                'method': 'Python venv + pip (PowerShell)',
                'install_command': 'python -m venv .venv; .\\.venv\\Scripts\\Activate.ps1; pip install django',
                'steps': [
                    'Create a virtual environment using python -m venv .venv.',
                    'Activate the environment in PowerShell and install Django via pip.',
                    'Verify with python -m django --version.',
                ],
                'verify_command': 'python -m django --version',
                'expected_output': '5.1.15',
            },
            'linux': {
                'method': 'Python venv + pip',
                'install_command': 'python3 -m venv .venv && source .venv/bin/activate && pip install django',
                'steps': [
                    'Ensure python3-venv is installed, then create and activate .venv.',
                    'Install Django using pip and verify the installed version.',
                ],
                'verify_command': 'python -m django --version',
                'expected_output': '5.1.15',
            },
        },
    },
    {
        'slug': 'nodejs',
        'monogram': 'Nd',
        'name': 'Node.js',
        'category': 'Runtimes & Containers',
        'origin_cli': False,
        'tagline': 'JavaScript runtime for building web servers, CLI tools, and frontend apps.',
        'description': (
            'Node.js runs JavaScript outside the browser and bundles npm, the world’s largest '
            'software registry. Essential for frontend build tools, Express APIs, and full-stack '
            'projects.'
        ),
        'accent_color': '#2C5E3B',
        'download_url': 'https://nodejs.org/en/download',
        'download_display': 'nodejs.org/en/download',
        'docs_url': 'https://nodejs.org/docs/latest/api/',
        'docs_display': 'nodejs.org/docs/latest/api/',
        'tutorial_url': 'https://nodejs.org/en/learn/getting-started/introduction-to-nodejs',
        'tutorial_display': 'nodejs.org/en/learn/...',
        'verify_command': 'node -v',
        'expected_output': 'v22.x.x',
        'setup_time_minutes': 5,
        'common_pitfalls': [
            'Prefer the LTS (even-numbered) release over Current for compatibility with class projects and libraries.',
        ],
        'os_guides': {
            'macos': {
                'method': 'Official LTS Installer or Homebrew',
                'install_command': 'brew install node@22',
                'steps': [
                    'Choose the LTS (Long Term Support) release from nodejs.org or install via Homebrew.',
                    'Verify both node and npm are reachable in a fresh terminal.',
                ],
                'verify_command': 'node -v',
                'expected_output': 'v22.14.0',
            },
            'windows': {
                'method': 'Windows LTS Installer (.msi)',
                'install_command': 'winget install OpenJS.NodeJS.LTS',
                'steps': [
                    'Download the LTS Windows installer from nodejs.org/en/download.',
                    'Complete the wizard with default PATH options enabled.',
                    'Open PowerShell and run node -v.',
                ],
                'verify_command': 'node -v',
                'expected_output': 'v22.14.0',
            },
            'linux': {
                'method': 'fnm / NodeSource',
                'install_command': 'curl -fsSL https://fnm.vercel.app/install | bash && fnm install --lts',
                'steps': [
                    'Use fnm or nvm rather than outdated distro apt packages.',
                    'Reload your shell profile and install the latest LTS version.',
                ],
                'verify_command': 'node -v',
                'expected_output': 'v22.14.0',
            },
        },
    },
    {
        'slug': 'homebrew',
        'monogram': 'Hb',
        'name': 'Homebrew',
        'category': 'Package Managers',
        'origin_cli': False,
        'tagline': 'The missing package manager for macOS and Linux.',
        'description': (
            'Homebrew simplifies installing and updating developer tools, compilers, and databases '
            'from a single clean terminal command without hunting for individual installers.'
        ),
        'accent_color': '#7A5329',
        'download_url': 'https://brew.sh/',
        'download_display': 'brew.sh/',
        'docs_url': 'https://docs.brew.sh/',
        'docs_display': 'docs.brew.sh/',
        'tutorial_url': 'https://docs.brew.sh/Manpage',
        'tutorial_display': 'docs.brew.sh/Manpage',
        'verify_command': 'brew --version',
        'expected_output': 'Homebrew 4.4.x',
        'setup_time_minutes': 6,
        'common_pitfalls': [
            'On Apple Silicon Macs, skipping the final "echo eval ..." PATH step causes "zsh: command not found: brew".',
        ],
        'os_guides': {
            'macos': {
                'method': 'Official Install Script',
                'install_command': '/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"',
                'steps': [
                    'Paste the official command from brew.sh into Terminal.',
                    'On Apple Silicon Macs, follow the "Next steps" commands printed at the end to add brew to ~/.zprofile.',
                    'Run brew --version to confirm setup.',
                ],
                'verify_command': 'brew --version',
                'expected_output': 'Homebrew 4.4.x',
            },
            'windows': {
                'method': 'Use winget natively (or Homebrew inside WSL2)',
                'install_command': 'winget --version',
                'steps': [
                    'Homebrew does not run natively on Windows; use Windows Package Manager (winget) in PowerShell instead.',
                    'If using WSL2 (Ubuntu on Windows), follow the Linux instructions inside your WSL terminal.',
                ],
                'verify_command': 'winget --version',
                'expected_output': 'v1.9.x',
            },
            'linux': {
                'method': 'Linuxbrew Install Script',
                'install_command': '/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"',
                'steps': [
                    'Ensure curl, git, and build-essential are installed first.',
                    'Run the install script and append the PATH line to ~/.bashrc.',
                ],
                'verify_command': 'brew --version',
                'expected_output': 'Homebrew 4.4.x',
            },
        },
    },
    {
        'slug': 'docker',
        'monogram': 'Dk',
        'name': 'Docker Desktop',
        'category': 'Runtimes & Containers',
        'origin_cli': False,
        'tagline': 'Package apps and databases into reproducible containers anywhere.',
        'description': (
            'Docker eliminates "it works on my machine" issues by bundling your code, runtime, and '
            'dependencies into isolated containers that behave identically on laptops and cloud '
            'servers.'
        ),
        'accent_color': '#1D5478',
        'download_url': 'https://www.docker.com/products/docker-desktop/',
        'download_display': 'docker.com/products/docker-desktop/',
        'docs_url': 'https://docs.docker.com/',
        'docs_display': 'docs.docker.com/',
        'tutorial_url': 'https://docs.docker.com/get-started/',
        'tutorial_display': 'docs.docker.com/get-started/',
        'verify_command': 'docker --version',
        'expected_output': 'Docker version 27.x',
        'setup_time_minutes': 10,
        'common_pitfalls': [
            'Docker commands fail if the Docker Desktop application is not open and running in the background.',
        ],
        'os_guides': {
            'macos': {
                'method': 'Docker Desktop for Mac (Apple Silicon / Intel)',
                'install_command': 'brew install --cask docker',
                'steps': [
                    'Download the matching Apple Silicon or Intel DMG from docker.com.',
                    'Launch Docker Desktop once from Applications so the daemon starts.',
                    'Confirm both CLI and engine work with docker --version.',
                ],
                'verify_command': 'docker --version',
                'expected_output': 'Docker version 27.4.0',
            },
            'windows': {
                'method': 'Docker Desktop with WSL 2 Backend',
                'install_command': 'wsl --install && winget install Docker.DockerDesktop',
                'steps': [
                    'Ensure WSL 2 is enabled (wsl --install) and restart if prompted.',
                    'Install Docker Desktop and keep the WSL 2 backend checked.',
                    'Launch Docker Desktop before running docker commands.',
                ],
                'verify_command': 'docker --version',
                'expected_output': 'Docker version 27.4.0',
            },
            'linux': {
                'method': 'Docker Engine + Compose Plugin',
                'install_command': 'sudo apt update && sudo apt install -y docker.io docker-compose-v2',
                'steps': [
                    'Install Docker Engine from Docker’s official apt repository or distro package.',
                    'Add your user to the docker group (sudo usermod -aG docker $USER) and re-login.',
                ],
                'verify_command': 'docker --version',
                'expected_output': 'Docker version 27.x',
            },
        },
    },
    {
        'slug': 'postgresql',
        'monogram': 'Pg',
        'name': 'PostgreSQL',
        'category': 'Databases',
        'origin_cli': False,
        'tagline': 'Reliable open-source relational database for Django apps and analytics.',
        'description': (
            'PostgreSQL is the industry-standard SQL database supporting complex queries, JSONB, '
            'and strict transactions for everything from university projects to production Django '
            'deployments.'
        ),
        'accent_color': '#2C4C6E',
        'download_url': 'https://www.postgresql.org/download/',
        'download_display': 'postgresql.org/download/',
        'docs_url': 'https://www.postgresql.org/docs/',
        'docs_display': 'postgresql.org/docs/',
        'tutorial_url': 'https://www.postgresql.org/docs/current/tutorial.html',
        'tutorial_display': 'postgresql.org/.../tutorial.html',
        'verify_command': 'psql --version',
        'expected_output': 'psql (PostgreSQL) 17.x',
        'setup_time_minutes': 8,
        'common_pitfalls': [
            'On Windows, psql is not added to PATH automatically—use SQL Shell or add the bin folder to System PATH.',
        ],
        'os_guides': {
            'macos': {
                'method': 'Homebrew or Postgres.app',
                'install_command': 'brew install postgresql@17 && brew services start postgresql@17',
                'steps': [
                    'Install PostgreSQL via Homebrew (or download Postgres.app for a menu-bar GUI).',
                    'Start the background database service.',
                    'Check psql --version in Terminal.',
                ],
                'verify_command': 'psql --version',
                'expected_output': 'psql (PostgreSQL) 17.2',
            },
            'windows': {
                'method': 'EnterpriseDB Windows Installer',
                'install_command': 'winget install PostgreSQL.PostgreSQL.17',
                'steps': [
                    'Run the installer from postgresql.org/download/windows/ and note the superuser password you choose.',
                    'Add C:\\Program Files\\PostgreSQL\\17\\bin to your System PATH if running psql from PowerShell.',
                ],
                'verify_command': 'psql --version',
                'expected_output': 'psql (PostgreSQL) 17.2',
            },
            'linux': {
                'method': 'apt Package + systemd Service',
                'install_command': 'sudo apt update && sudo apt install -y postgresql postgresql-contrib',
                'steps': [
                    'Install postgresql and postgresql-contrib.',
                    'Verify the service is active with sudo systemctl status postgresql.',
                ],
                'verify_command': 'psql --version',
                'expected_output': 'psql (PostgreSQL) 16.x',
            },
        },
    },
    {
        'slug': 'gcc',
        'monogram': 'C+',
        'name': 'C++ (GCC / Clang)',
        'category': 'Programming Languages',
        'origin_cli': False,
        'tagline': 'Compiled systems language for data structures, algorithms, and performance.',
        'description': (
            'Essential for university systems and data-structures courses (such as UIC CS 251 & '
            'CS 341). Compile C and C++ programs locally with GCC or Clang and debug in VS Code.'
        ),
        'accent_color': '#3D4B5C',
        'download_url': 'https://gcc.gnu.org/install/',
        'download_display': 'gcc.gnu.org/install/',
        'docs_url': 'https://gcc.gnu.org/onlinedocs/',
        'docs_display': 'gcc.gnu.org/onlinedocs/',
        'tutorial_url': 'https://www.learncpp.com/',
        'tutorial_display': 'learncpp.com/',
        'verify_command': 'g++ --version',
        'expected_output': 'g++ / Apple clang 14+',
        'setup_time_minutes': 8,
        'common_pitfalls': [
            'On Windows, avoid unmaintained legacy MinGW builds; MSYS2 UCRT64 provides modern C++20/23 support.',
        ],
        'os_guides': {
            'macos': {
                'method': 'Xcode Command Line Tools',
                'install_command': 'xcode-select --install',
                'steps': [
                    'Run xcode-select --install to get Apple Clang (mapped to g++ and clang++).',
                    'Accept the license prompt if needed and check g++ --version.',
                ],
                'verify_command': 'g++ --version',
                'expected_output': 'Apple clang version 16.0.0',
            },
            'windows': {
                'method': 'MSYS2 (MinGW-w64 UCRT64)',
                'install_command': 'winget install MSYS2.MSYS2',
                'steps': [
                    'Install MSYS2, open MSYS2 UCRT64, and run: pacman -S mingw-w64-ucrt-x86_64-gcc.',
                    'Add C:\\msys64\\ucrt64\\bin to your Windows Environment PATH.',
                    'Open a new PowerShell and verify g++ --version.',
                ],
                'verify_command': 'g++ --version',
                'expected_output': 'g++ (MSYS2 project) 14.x',
            },
            'linux': {
                'method': 'build-essential Meta-Package',
                'install_command': 'sudo apt update && sudo apt install -y build-essential gdb',
                'steps': [
                    'Install build-essential and gdb (the GNU debugger).',
                    'Confirm both g++ and make are ready.',
                ],
                'verify_command': 'g++ --version',
                'expected_output': 'g++ (Ubuntu) 13.x',
            },
        },
    },
    {
        'slug': 'java',
        'monogram': 'Jv',
        'name': 'Java (OpenJDK)',
        'category': 'Programming Languages',
        'origin_cli': False,
        'tagline': 'Cross-platform JVM language used in coursework and enterprise backends.',
        'description': (
            'Eclipse Temurin provides free, production-ready OpenJDK builds for running and '
            'compiling Java programs in university software design courses and backend services.'
        ),
        'accent_color': '#8A4E27',
        'download_url': 'https://adoptium.net/',
        'download_display': 'adoptium.net/',
        'docs_url': 'https://docs.oracle.com/en/java/',
        'docs_display': 'docs.oracle.com/en/java/',
        'tutorial_url': 'https://dev.java/learn/',
        'tutorial_display': 'dev.java/learn/',
        'verify_command': 'java -version',
        'expected_output': 'openjdk version "21.0.x"',
        'setup_time_minutes': 5,
        'common_pitfalls': [
            'Installing only a JRE lets you run Java programs, but you need the full JDK to compile with javac.',
        ],
        'os_guides': {
            'macos': {
                'method': 'Eclipse Temurin via Homebrew or PKG',
                'install_command': 'brew install --cask temurin@21',
                'steps': [
                    'Install Temurin 21 LTS via adoptium.net or Homebrew.',
                    'Verify both java -version and javac -version work.',
                ],
                'verify_command': 'java -version',
                'expected_output': 'openjdk version "21.0.5"',
            },
            'windows': {
                'method': 'Temurin MSI Installer',
                'install_command': 'winget install EclipseAdoptium.Temurin.21.JDK',
                'steps': [
                    'Download the .msi installer from adoptium.net.',
                    'In the installer options, enable "Set JAVA_HOME variable" and "Add to PATH".',
                ],
                'verify_command': 'java -version',
                'expected_output': 'openjdk version "21.0.5"',
            },
            'linux': {
                'method': 'OpenJDK 21 Package',
                'install_command': 'sudo apt update && sudo apt install -y openjdk-21-jdk',
                'steps': [
                    'Install the full JDK (not just the JRE) so you have the javac compiler.',
                    'Verify java -version and javac -version.',
                ],
                'verify_command': 'java -version',
                'expected_output': 'openjdk version "21.0.5"',
            },
        },
    },
    {
        'slug': 'gh-cli',
        'monogram': 'Gh',
        'name': 'GitHub CLI',
        'category': 'Version Control',
        'origin_cli': False,
        'tagline': 'Create pull requests, clone repos, and manage issues from your terminal.',
        'description': (
            'GitHub CLI (gh) brings pull requests, issues, and repository cloning directly to your '
            'command line, and handles HTTPS authentication cleanly without personal access token '
            'headaches.'
        ),
        'accent_color': '#252D29',
        'download_url': 'https://cli.github.com/',
        'download_display': 'cli.github.com/',
        'docs_url': 'https://cli.github.com/manual/',
        'docs_display': 'cli.github.com/manual/',
        'tutorial_url': 'https://docs.github.com/en/github-cli/github-cli/quickstart',
        'tutorial_display': 'docs.github.com/.../quickstart',
        'verify_command': 'gh --version',
        'expected_output': 'gh version 2.63.x',
        'setup_time_minutes': 3,
        'common_pitfalls': [
            'Running gh auth login automatically sets up Git credentials so git push works smoothly over HTTPS.',
        ],
        'os_guides': {
            'macos': {
                'method': 'Homebrew',
                'install_command': 'brew install gh',
                'steps': [
                    'Install GitHub CLI using Homebrew.',
                    'Authenticate once with gh auth login and follow the browser prompt.',
                ],
                'verify_command': 'gh --version',
                'expected_output': 'gh version 2.63.x',
            },
            'windows': {
                'method': 'winget',
                'install_command': 'winget install --id GitHub.cli',
                'steps': [
                    'Run winget install --id GitHub.cli in PowerShell.',
                    'Restart your terminal and authenticate with gh auth login.',
                ],
                'verify_command': 'gh --version',
                'expected_output': 'gh version 2.63.x',
            },
            'linux': {
                'method': 'Official apt / dnf Repo',
                'install_command': 'sudo apt update && sudo apt install -y gh',
                'steps': [
                    'Install gh via your package manager or cli.github.com instructions.',
                    'Authenticate via gh auth login.',
                ],
                'verify_command': 'gh --version',
                'expected_output': 'gh version 2.63.x',
            },
        },
    },
]

PATHS_DATA = [
    {
        'slug': 'first-laptop',
        'title': 'New Computer Starter',
        'audience': 'First-time programmers & fresh laptops',
        'duration_label': '20 min setup',
        'description': (
            'The four essential tools to install before your first class or tutorial: an editor, '
            'version control, a dependable scripting language, and a package manager.'
        ),
        'tool_slugs': ['vscode', 'git', 'python', 'homebrew'],
    },
    {
        'slug': 'uic-cli-origins',
        'title': 'Classic Ruby Café Quartet',
        'audience': 'CS students & CLI explorers',
        'duration_label': '22 min setup',
        'description': (
            'The four original tools from the UIC CS 341 Ruby Café prototype—everything needed to '
            'write scripts, track commits, and build CLI projects.'
        ),
        'tool_slugs': ['python', 'ruby', 'git', 'vscode'],
    },
    {
        'slug': 'python-django-web',
        'title': 'Python & Django Web Roast',
        'audience': 'Self-taught devs & full-stack builders',
        'duration_label': '24 min setup',
        'description': (
            'Set up Python, Django, PostgreSQL, and GitHub CLI to build database-backed web '
            'applications with clean templates and server routes.'
        ),
        'tool_slugs': ['python', 'django', 'postgresql', 'gh-cli'],
    },
    {
        'slug': 'systems-hackathon',
        'title': 'CS Coursework & Hackathon Kit',
        'audience': 'Hackathon builders & systems courses',
        'duration_label': '28 min setup',
        'description': (
            'Compile C++ or Java coursework locally and package team prototypes inside '
            'reproducible Docker containers.'
        ),
        'tool_slugs': ['vscode', 'gcc', 'java', 'docker'],
    },
]


class Command(BaseCommand):
    help = 'Seed Developer Café database with curated developer tools, OS guides, and learning paths.'

    def handle(self, *args, **options):
        tool_by_slug = {}
        for idx, data in enumerate(TOOLS_DATA):
            os_guides = data['os_guides']
            tool, _ = DeveloperTool.objects.update_or_create(
                slug=data['slug'],
                defaults={
                    'monogram': data['monogram'],
                    'name': data['name'],
                    'category': data['category'],
                    'origin_cli': data['origin_cli'],
                    'tagline': data['tagline'],
                    'description': data['description'],
                    'accent_color': data['accent_color'],
                    'download_url': data['download_url'],
                    'download_display': data['download_display'],
                    'docs_url': data['docs_url'],
                    'docs_display': data['docs_display'],
                    'tutorial_url': data['tutorial_url'],
                    'tutorial_display': data['tutorial_display'],
                    'verify_command': data['verify_command'],
                    'expected_output': data['expected_output'],
                    'setup_time_minutes': data['setup_time_minutes'],
                    'common_pitfalls': data['common_pitfalls'],
                    'sort_order': idx,
                },
            )
            for os_name, guide in os_guides.items():
                OsSetupGuide.objects.update_or_create(
                    tool=tool,
                    os_name=os_name,
                    defaults={
                        'method': guide['method'],
                        'install_command': guide['install_command'],
                        'steps': guide['steps'],
                        'verify_command': guide['verify_command'],
                        'expected_output': guide['expected_output'],
                    },
                )
            tool_by_slug[tool.slug] = tool

        for idx, p_data in enumerate(PATHS_DATA):
            path_obj, _ = LearningPath.objects.update_or_create(
                slug=p_data['slug'],
                defaults={
                    'title': p_data['title'],
                    'audience': p_data['audience'],
                    'duration_label': p_data['duration_label'],
                    'description': p_data['description'],
                    'sort_order': idx,
                },
            )
            LearningPathItem.objects.filter(learning_path=path_obj).delete()
            for pos, slug in enumerate(p_data['tool_slugs']):
                if slug in tool_by_slug:
                    LearningPathItem.objects.create(
                        learning_path=path_obj,
                        tool=tool_by_slug[slug],
                        position=pos,
                    )

        self.stdout.write(
            self.style.SUCCESS(
                f'Seeded {len(TOOLS_DATA)} tools and {len(PATHS_DATA)} learning paths.'
            )
        )
