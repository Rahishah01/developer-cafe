export type ToolCategory =
  | 'Programming Languages'
  | 'Version Control'
  | 'Code Editors'
  | 'Runtimes & Containers'
  | 'Package Managers'
  | 'Databases';

export type OperatingSystem = 'macos' | 'windows' | 'linux';

export interface OsSetupGuide {
  method: string;
  command?: string;
  steps: string[];
  verifyCommand: string;
  expectedOutput: string;
}

export interface DeveloperTool {
  id: string;
  monogram: string;
  name: string;
  category: ToolCategory;
  originCli?: boolean;
  tagline: string;
  description: string;
  accentBg: string;
  downloadUrl: string;
  downloadDisplay: string;
  docsUrl: string;
  docsDisplay: string;
  tutorialUrl: string;
  tutorialDisplay: string;
  verifyCommand: string;
  expectedOutput: string;
  setupTimeMinutes: number;
  osGuides: Record<OperatingSystem, OsSetupGuide>;
  commonPitfalls: string[];
}

export interface LearningPath {
  id: string;
  title: string;
  audience: string;
  durationLabel: string;
  description: string;
  toolIds: string[];
}

export const CATEGORIES: ('All' | ToolCategory)[] = [
  'All',
  'Programming Languages',
  'Version Control',
  'Code Editors',
  'Runtimes & Containers',
  'Package Managers',
  'Databases',
];

export const DEVELOPER_TOOLS: DeveloperTool[] = [
  {
    id: 'python',
    monogram: 'Py',
    name: 'Python',
    category: 'Programming Languages',
    originCli: true,
    tagline: 'Readable, versatile language for scripting, data, and CS coursework.',
    description:
      'Python is widely used for introductory computer science, automation, backend APIs, and machine learning. Its clean syntax lets beginners focus on problem-solving instead of boilerplate.',
    accentBg: 'bg-pine-900',
    downloadUrl: 'https://www.python.org/downloads/',
    downloadDisplay: 'python.org/downloads/',
    docsUrl: 'https://docs.python.org/3/',
    docsDisplay: 'docs.python.org/3/',
    tutorialUrl: 'https://docs.python.org/3/tutorial/',
    tutorialDisplay: 'docs.python.org/3/tutorial/',
    verifyCommand: 'python --version',
    expectedOutput: 'Python 3.13.x',
    setupTimeMinutes: 5,
    osGuides: {
      macos: {
        method: 'Official macOS Installer or Homebrew',
        command: 'brew install python',
        steps: [
          'Download the universal macOS installer from python.org/downloads/ or run the Homebrew command.',
          'Open a fresh Terminal window so your updated PATH takes effect.',
          'Note that macOS often maps the command to python3 rather than python.',
        ],
        verifyCommand: 'python3 --version',
        expectedOutput: 'Python 3.13.2',
      },
      windows: {
        method: 'Official Windows Installer (.exe)',
        command: 'winget install Python.Python.3.13',
        steps: [
          'Run the installer from python.org/downloads/ (or install via winget).',
          'Important: Check the box labeled "Add python.exe to PATH" on the very first screen.',
          'Open Command Prompt or PowerShell and run the verification command.',
        ],
        verifyCommand: 'python --version',
        expectedOutput: 'Python 3.13.2',
      },
      linux: {
        method: 'Distribution Package Manager (apt / dnf)',
        command: 'sudo apt update && sudo apt install -y python3 python3-pip',
        steps: [
          'Most Linux distributions ship with Python 3 preinstalled; ensure pip and venv are included.',
          'Run the apt command (or dnf install python3 on Fedora) in your terminal.',
          'Confirm both the interpreter and pip package manager respond.',
        ],
        verifyCommand: 'python3 --version',
        expectedOutput: 'Python 3.12.x',
      },
    },
    commonPitfalls: [
      'On Windows, forgetting to check "Add python.exe to PATH" prevents python from working in PowerShell.',
      'On macOS and Linux, use python3 if python points to a missing legacy binary.',
    ],
  },
  {
    id: 'ruby',
    monogram: 'Rb',
    name: 'Ruby',
    category: 'Programming Languages',
    originCli: true,
    tagline: 'Expressive object-oriented language that inspired the original Ruby Café.',
    description:
      'Designed for programmer happiness, Ruby powers clean CLI prototypes, automation scripts, and Rails web applications. Developer Café originally began as a UIC CS 341 Ruby CLI project.',
    accentBg: 'bg-[#7A2E2A]',
    downloadUrl: 'https://www.ruby-lang.org/en/downloads/',
    downloadDisplay: 'ruby-lang.org/en/downloads/',
    docsUrl: 'https://ruby-doc.org/',
    docsDisplay: 'ruby-doc.org/',
    tutorialUrl: 'https://www.ruby-lang.org/en/documentation/quickstart/',
    tutorialDisplay: 'ruby-lang.org/.../quickstart/',
    verifyCommand: 'ruby -v',
    expectedOutput: 'ruby 3.3.x',
    setupTimeMinutes: 7,
    osGuides: {
      macos: {
        method: 'Homebrew (recommended over system Ruby)',
        command: 'brew install ruby',
        steps: [
          'Avoid relying on the older Ruby bundled with macOS; install a modern version with Homebrew.',
          'Add Homebrew Ruby to your ~/.zshrc PATH as printed at the end of installation.',
          'Restart your terminal session and verify the active Ruby version.',
        ],
        verifyCommand: 'ruby -v',
        expectedOutput: 'ruby 3.3.6 (2024-11-05)',
      },
      windows: {
        method: 'RubyInstaller for Windows',
        command: 'winget install RubyInstallerTeam.RubyWithDevKit.3.3',
        steps: [
          'Download Ruby+Devkit from rubyinstaller.org or install via winget.',
          'Keep the default option to run "ridk install" at the end for native gem support.',
          'Open a new terminal and verify ruby -v.',
        ],
        verifyCommand: 'ruby -v',
        expectedOutput: 'ruby 3.3.6 (x64-mingw-ucrt)',
      },
      linux: {
        method: 'Package Manager or rbenv',
        command: 'sudo apt update && sudo apt install -y ruby-full',
        steps: [
          'Install ruby-full via apt for quick coursework, or use rbenv if managing multiple versions.',
          'Confirm both ruby and gem are available in your shell.',
        ],
        verifyCommand: 'ruby -v',
        expectedOutput: 'ruby 3.2.x',
      },
    },
    commonPitfalls: [
      'macOS ships an older system Ruby that requires sudo for gems—install via Homebrew or rbenv instead.',
    ],
  },
  {
    id: 'git',
    monogram: 'Gt',
    name: 'Git',
    category: 'Version Control',
    originCli: true,
    tagline: 'Distributed version control for tracking code history and collaborating.',
    description:
      'Git lets you snapshot changes, experiment safely on branches, and collaborate with teammates on GitHub or GitLab. Every modern engineering workflow starts with Git configured.',
    accentBg: 'bg-[#9E4226]',
    downloadUrl: 'https://git-scm.com/downloads',
    downloadDisplay: 'git-scm.com/downloads',
    docsUrl: 'https://git-scm.com/doc',
    docsDisplay: 'git-scm.com/doc',
    tutorialUrl: 'https://git-scm.com/book/en/v2',
    tutorialDisplay: 'git-scm.com/book/en/v2',
    verifyCommand: 'git --version',
    expectedOutput: 'git version 2.47.x',
    setupTimeMinutes: 4,
    osGuides: {
      macos: {
        method: 'Xcode Command Line Tools or Homebrew',
        command: 'xcode-select --install',
        steps: [
          'Run xcode-select --install in Terminal (or brew install git for the newest release).',
          'Set your commit identity with git config --global user.name and user.email.',
          'Verify Git responds with its version number.',
        ],
        verifyCommand: 'git --version',
        expectedOutput: 'git version 2.47.1',
      },
      windows: {
        method: 'Git for Windows (includes Git Bash)',
        command: 'winget install Git.Git',
        steps: [
          'Download Git for Windows from git-scm.com/downloads or run winget.',
          'Accept defaults (choosing VS Code as your default editor if installed).',
          'Verify in PowerShell or Git Bash, then configure user.name and user.email.',
        ],
        verifyCommand: 'git --version',
        expectedOutput: 'git version 2.47.1.windows.1',
      },
      linux: {
        method: 'System Package Manager',
        command: 'sudo apt update && sudo apt install -y git',
        steps: [
          'Install Git using your distribution package manager.',
          'Set your global identity with git config --global user.name "Your Name".',
        ],
        verifyCommand: 'git --version',
        expectedOutput: 'git version 2.43.0',
      },
    },
    commonPitfalls: [
      'Remember to set user.name and user.email before your first commit, otherwise Git will prompt an error.',
    ],
  },
  {
    id: 'vscode',
    monogram: 'Vs',
    name: 'VS Code',
    category: 'Code Editors',
    originCli: true,
    tagline: 'Lightweight, extensible code editor with integrated terminal and debugging.',
    description:
      'Visual Studio Code combines fast file editing with syntax highlighting, IntelliSense autocomplete, built-in Git tools, and an integrated terminal across Windows, macOS, and Linux.',
    accentBg: 'bg-[#1D4E7A]',
    downloadUrl: 'https://code.visualstudio.com/download',
    downloadDisplay: 'code.visualstudio.com/download',
    docsUrl: 'https://code.visualstudio.com/docs',
    docsDisplay: 'code.visualstudio.com/docs',
    tutorialUrl: 'https://code.visualstudio.com/docs/getstarted/introvideos',
    tutorialDisplay: 'code.visualstudio.com/.../introvideos',
    verifyCommand: 'code --version',
    expectedOutput: '1.96.x',
    setupTimeMinutes: 5,
    osGuides: {
      macos: {
        method: 'macOS Universal Zip + Shell Command',
        command: 'brew install --cask visual-studio-code',
        steps: [
          'Download VS Code and drag Visual Studio Code.app into your Applications folder.',
          'Open VS Code, press Cmd+Shift+P, and run "Shell Command: Install \'code\' command in PATH".',
          'Open Terminal and test code --version.',
        ],
        verifyCommand: 'code --version',
        expectedOutput: '1.96.2 (x64/arm64)',
      },
      windows: {
        method: 'Windows User Installer',
        command: 'winget install Microsoft.VisualStudioCode',
        steps: [
          'Run the installer from code.visualstudio.com/download.',
          'Check "Add to PATH" and "Open with Code" context menu options during setup.',
          'Open a new terminal and run code --version.',
        ],
        verifyCommand: 'code --version',
        expectedOutput: '1.96.2',
      },
      linux: {
        method: 'Official .deb / .rpm Package or Snap',
        command: 'sudo snap install code --classic',
        steps: [
          'Download the .deb or .rpm package from code.visualstudio.com/download or install via snap.',
          'Verify the code binary is available from your shell.',
        ],
        verifyCommand: 'code --version',
        expectedOutput: '1.96.2',
      },
    },
    commonPitfalls: [
      'On macOS, the "code" CLI command is not enabled automatically—enable it from the Command Palette (Cmd+Shift+P).',
    ],
  },
  {
    id: 'nodejs',
    monogram: 'Nd',
    name: 'Node.js',
    category: 'Runtimes & Containers',
    tagline: 'JavaScript runtime for building web servers, CLI tools, and React apps.',
    description:
      'Node.js runs JavaScript outside the browser and bundles npm, the world’s largest software registry. Essential for frontend tooling, Vite, Express APIs, and full-stack projects.',
    accentBg: 'bg-[#2C5E3B]',
    downloadUrl: 'https://nodejs.org/en/download',
    downloadDisplay: 'nodejs.org/en/download',
    docsUrl: 'https://nodejs.org/docs/latest/api/',
    docsDisplay: 'nodejs.org/docs/latest/api/',
    tutorialUrl: 'https://nodejs.org/en/learn/getting-started/introduction-to-nodejs',
    tutorialDisplay: 'nodejs.org/en/learn/...',
    verifyCommand: 'node -v',
    expectedOutput: 'v22.x.x',
    setupTimeMinutes: 5,
    osGuides: {
      macos: {
        method: 'Official LTS Installer or fnm/nvm',
        command: 'brew install node@22',
        steps: [
          'Choose the LTS (Long Term Support) release from nodejs.org or install via Homebrew.',
          'Verify both node and npm are reachable in a fresh terminal.',
        ],
        verifyCommand: 'node -v && npm -v',
        expectedOutput: 'v22.14.0 / 10.9.x',
      },
      windows: {
        method: 'Windows LTS Installer (.msi)',
        command: 'winget install OpenJS.NodeJS.LTS',
        steps: [
          'Download the LTS Windows installer from nodejs.org/en/download.',
          'Complete the wizard with default PATH options enabled.',
          'Open PowerShell and run node -v.',
        ],
        verifyCommand: 'node -v',
        expectedOutput: 'v22.14.0',
      },
      linux: {
        method: 'NodeSource / fnm',
        command: 'curl -fsSL https://fnm.vercel.app/install | bash && fnm install --lts',
        steps: [
          'Use fnm or nvm rather than outdated distro apt packages.',
          'Reload your shell profile and install the latest LTS version.',
        ],
        verifyCommand: 'node -v',
        expectedOutput: 'v22.14.0',
      },
    },
    commonPitfalls: [
      'Prefer the LTS (even-numbered) release over Current for compatibility with class projects and libraries.',
    ],
  },
  {
    id: 'homebrew',
    monogram: 'Hb',
    name: 'Homebrew',
    category: 'Package Managers',
    tagline: 'The missing package manager for macOS and Linux.',
    description:
      'Homebrew simplifies installing and updating developer tools, compilers, and databases from a single clean terminal command without hunting for individual installers.',
    accentBg: 'bg-[#7A5329]',
    downloadUrl: 'https://brew.sh/',
    downloadDisplay: 'brew.sh/',
    docsUrl: 'https://docs.brew.sh/',
    docsDisplay: 'docs.brew.sh/',
    tutorialUrl: 'https://docs.brew.sh/Manpage',
    tutorialDisplay: 'docs.brew.sh/Manpage',
    verifyCommand: 'brew --version',
    expectedOutput: 'Homebrew 4.4.x',
    setupTimeMinutes: 6,
    osGuides: {
      macos: {
        method: 'Official Install Script',
        command: '/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"',
        steps: [
          'Paste the official command from brew.sh into Terminal.',
          'On Apple Silicon Macs, follow the "Next steps" commands printed at the end to add brew to ~/.zprofile.',
          'Run brew --version to confirm setup.',
        ],
        verifyCommand: 'brew --version',
        expectedOutput: 'Homebrew 4.4.x',
      },
      windows: {
        method: 'Use winget natively (or Homebrew inside WSL2)',
        command: 'winget --version',
        steps: [
          'Homebrew does not run natively on Windows; use Windows Package Manager (winget) in PowerShell instead.',
          'If using WSL2 (Ubuntu on Windows), follow the Linux instructions inside your WSL terminal.',
        ],
        verifyCommand: 'winget --version',
        expectedOutput: 'v1.9.x',
      },
      linux: {
        method: 'Linuxbrew Install Script',
        command: '/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"',
        steps: [
          'Ensure curl, git, and build-essential are installed first.',
          'Run the install script and append the PATH line to ~/.bashrc.',
        ],
        verifyCommand: 'brew --version',
        expectedOutput: 'Homebrew 4.4.x',
      },
    },
    commonPitfalls: [
      'On Apple Silicon (M1–M4) Macs, skipping the final "echo eval ..." PATH step causes "zsh: command not found: brew".',
    ],
  },
  {
    id: 'typescript',
    monogram: 'Ts',
    name: 'TypeScript',
    category: 'Programming Languages',
    tagline: 'Typed JavaScript that catches bugs before your code runs.',
    description:
      'TypeScript adds static type definitions on top of JavaScript, improving editor autocomplete, refactoring confidence, and team collaboration in modern web codebases.',
    accentBg: 'bg-[#265080]',
    downloadUrl: 'https://www.typescriptlang.org/download',
    downloadDisplay: 'typescriptlang.org/download',
    docsUrl: 'https://www.typescriptlang.org/docs/',
    docsDisplay: 'typescriptlang.org/docs/',
    tutorialUrl: 'https://www.typescriptlang.org/docs/handbook/typescript-in-5-minutes.html',
    tutorialDisplay: 'typescriptlang.org/.../5-minutes',
    verifyCommand: 'tsc --version',
    expectedOutput: 'Version 5.7.x',
    setupTimeMinutes: 3,
    osGuides: {
      macos: {
        method: 'npm Global or Project Dependency (requires Node.js)',
        command: 'npm install -g typescript',
        steps: [
          'Install Node.js first if you have not already.',
          'Install TypeScript globally or per-project with npm install -D typescript.',
          'Verify the compiler responds to tsc --version.',
        ],
        verifyCommand: 'tsc --version',
        expectedOutput: 'Version 5.7.x',
      },
      windows: {
        method: 'npm via Node.js',
        command: 'npm install -g typescript',
        steps: [
          'Ensure Node.js is installed and in your PATH.',
          'Run npm install -g typescript in PowerShell.',
          'Confirm the compiler version with tsc --version.',
        ],
        verifyCommand: 'tsc --version',
        expectedOutput: 'Version 5.7.x',
      },
      linux: {
        method: 'npm via Node.js',
        command: 'npm install -g typescript',
        steps: [
          'Install via npm globally or inside your project directory.',
          'Initialize a config file in a project using npx tsc --init.',
        ],
        verifyCommand: 'tsc --version',
        expectedOutput: 'Version 5.7.x',
      },
    },
    commonPitfalls: [
      'If PowerShell blocks running global npm scripts on Windows, run npx tsc --version inside a project or update execution policy.',
    ],
  },
  {
    id: 'docker',
    monogram: 'Dk',
    name: 'Docker Desktop',
    category: 'Runtimes & Containers',
    tagline: 'Package apps and databases into reproducible containers anywhere.',
    description:
      'Docker eliminates "it works on my machine" issues by bundling your code, runtime, and dependencies into isolated containers that behave identically on laptops and cloud servers.',
    accentBg: 'bg-[#1D5478]',
    downloadUrl: 'https://www.docker.com/products/docker-desktop/',
    downloadDisplay: 'docker.com/products/docker-desktop/',
    docsUrl: 'https://docs.docker.com/',
    docsDisplay: 'docs.docker.com/',
    tutorialUrl: 'https://docs.docker.com/get-started/',
    tutorialDisplay: 'docs.docker.com/get-started/',
    verifyCommand: 'docker --version',
    expectedOutput: 'Docker version 27.x',
    setupTimeMinutes: 10,
    osGuides: {
      macos: {
        method: 'Docker Desktop for Mac (Apple Silicon / Intel)',
        command: 'brew install --cask docker',
        steps: [
          'Download the matching Apple Silicon or Intel DMG from docker.com.',
          'Launch Docker Desktop once from Applications so the daemon starts.',
          'Confirm both CLI and engine work with docker --version.',
        ],
        verifyCommand: 'docker --version',
        expectedOutput: 'Docker version 27.4.0',
      },
      windows: {
        method: 'Docker Desktop with WSL 2 Backend',
        command: 'wsl --install && winget install Docker.DockerDesktop',
        steps: [
          'Ensure WSL 2 is enabled (wsl --install) and restart if prompted.',
          'Install Docker Desktop and keep the WSL 2 backend checked.',
          'Launch Docker Desktop before running docker commands.',
        ],
        verifyCommand: 'docker --version',
        expectedOutput: 'Docker version 27.4.0',
      },
      linux: {
        method: 'Docker Engine + Compose Plugin',
        command: 'sudo apt update && sudo apt install -y docker.io docker-compose-v2',
        steps: [
          'Install Docker Engine from Docker’s official apt repository or distro package.',
          'Add your user to the docker group (sudo usermod -aG docker $USER) and re-login.',
        ],
        verifyCommand: 'docker --version',
        expectedOutput: 'Docker version 27.x',
      },
    },
    commonPitfalls: [
      'Docker commands fail if the Docker Desktop app isn’t open and running in the background.',
    ],
  },
  {
    id: 'postgresql',
    monogram: 'Pg',
    name: 'PostgreSQL',
    category: 'Databases',
    tagline: 'Reliable open-source relational database for web apps and analytics.',
    description:
      'PostgreSQL is the industry-standard SQL database supporting complex queries, JSONB, strict transactions, and vector extensions for everything from class projects to production apps.',
    accentBg: 'bg-[#2C4C6E]',
    downloadUrl: 'https://www.postgresql.org/download/',
    downloadDisplay: 'postgresql.org/download/',
    docsUrl: 'https://www.postgresql.org/docs/',
    docsDisplay: 'postgresql.org/docs/',
    tutorialUrl: 'https://www.postgresql.org/docs/current/tutorial.html',
    tutorialDisplay: 'postgresql.org/.../tutorial.html',
    verifyCommand: 'psql --version',
    expectedOutput: 'psql (PostgreSQL) 17.x',
    setupTimeMinutes: 8,
    osGuides: {
      macos: {
        method: 'Homebrew or Postgres.app',
        command: 'brew install postgresql@17 && brew services start postgresql@17',
        steps: [
          'Install PostgreSQL via Homebrew (or download Postgres.app for a menu-bar GUI).',
          'Start the background database service.',
          'Check psql --version in Terminal.',
        ],
        verifyCommand: 'psql --version',
        expectedOutput: 'psql (PostgreSQL) 17.2',
      },
      windows: {
        method: 'EnterpriseDB Windows Installer',
        command: 'winget install PostgreSQL.PostgreSQL.17',
        steps: [
          'Run the installer from postgresql.org/download/windows/ and note the superuser password you choose.',
          'Add C:\\Program Files\\PostgreSQL\\17\\bin to your System PATH if running psql from PowerShell.',
        ],
        verifyCommand: 'psql --version',
        expectedOutput: 'psql (PostgreSQL) 17.2',
      },
      linux: {
        method: 'apt Package + systemd Service',
        command: 'sudo apt update && sudo apt install -y postgresql postgresql-contrib',
        steps: [
          'Install postgresql and postgresql-contrib.',
          'Verify the service is active with sudo systemctl status postgresql.',
        ],
        verifyCommand: 'psql --version',
        expectedOutput: 'psql (PostgreSQL) 16.x',
      },
    },
    commonPitfalls: [
      'On Windows, psql is not added to PATH automatically—use pgAdmin, SQL Shell, or add the bin folder to PATH.',
    ],
  },
  {
    id: 'gcc',
    monogram: 'C+',
    name: 'C++ (GCC / Clang)',
    category: 'Programming Languages',
    tagline: 'Compiled systems language for data structures, algorithms, and performance.',
    description:
      'Essential for university systems and data-structures courses (like UIC CS 251 & CS 341). Compile C and C++ programs locally with GCC or Clang and debug with VS Code.',
    accentBg: 'bg-[#3D4B5C]',
    downloadUrl: 'https://gcc.gnu.org/install/',
    downloadDisplay: 'gcc.gnu.org/install/',
    docsUrl: 'https://gcc.gnu.org/onlinedocs/',
    docsDisplay: 'gcc.gnu.org/onlinedocs/',
    tutorialUrl: 'https://www.learncpp.com/',
    tutorialDisplay: 'learncpp.com/',
    verifyCommand: 'g++ --version',
    expectedOutput: 'g++ / Apple clang 14+',
    setupTimeMinutes: 8,
    osGuides: {
      macos: {
        method: 'Xcode Command Line Tools',
        command: 'xcode-select --install',
        steps: [
          'Run xcode-select --install to get Apple Clang (mapped to g++ and clang++).',
          'Accept the license prompt if needed and check g++ --version.',
        ],
        verifyCommand: 'g++ --version',
        expectedOutput: 'Apple clang version 16.0.0',
      },
      windows: {
        method: 'MSYS2 (MinGW-w64 UCRT64)',
        command: 'winget install MSYS2.MSYS2',
        steps: [
          'Install MSYS2, open the MSYS2 UCRT64 terminal, and run: pacman -S mingw-w64-ucrt-x86_64-gcc.',
          'Add C:\\msys64\\ucrt64\\bin to your Windows Environment PATH.',
          'Open a new PowerShell and verify g++ --version.',
        ],
        verifyCommand: 'g++ --version',
        expectedOutput: 'g++ (Rev, Built by MSYS2 project) 14.x',
      },
      linux: {
        method: 'build-essential Meta-Package',
        command: 'sudo apt update && sudo apt install -y build-essential gdb',
        steps: [
          'Install build-essential and gdb (the GNU debugger).',
          'Confirm both g++ and make are ready.',
        ],
        verifyCommand: 'g++ --version',
        expectedOutput: 'g++ (Ubuntu) 13.x',
      },
    },
    commonPitfalls: [
      'On Windows, avoid unmaintained MinGW installers from 2013; MSYS2 UCRT64 gives modern C++20/23 support.',
    ],
  },
  {
    id: 'java',
    monogram: 'Jv',
    name: 'Java (OpenJDK)',
    category: 'Programming Languages',
    tagline: 'Cross-platform JVM language used in coursework and enterprise backends.',
    description:
      'Eclipse Temurin provides free, production-ready OpenJDK builds for running and compiling Java programs in university software design courses and backend services.',
    accentBg: 'bg-[#8A4E27]',
    downloadUrl: 'https://adoptium.net/',
    downloadDisplay: 'adoptium.net/',
    docsUrl: 'https://docs.oracle.com/en/java/',
    docsDisplay: 'docs.oracle.com/en/java/',
    tutorialUrl: 'https://dev.java/learn/',
    tutorialDisplay: 'dev.java/learn/',
    verifyCommand: 'java -version',
    expectedOutput: 'openjdk version "21.0.x"',
    setupTimeMinutes: 5,
    osGuides: {
      macos: {
        method: 'Eclipse Temurin via Homebrew or PKG',
        command: 'brew install --cask temurin@21',
        steps: [
          'Install Temurin 21 LTS via adoptium.net or Homebrew.',
          'Verify both java -version and javac -version work.',
        ],
        verifyCommand: 'java -version',
        expectedOutput: 'openjdk version "21.0.5"',
      },
      windows: {
        method: 'Temurin MSI Installer',
        command: 'winget install EclipseAdoptium.Temurin.21.JDK',
        steps: [
          'Download the .msi installer from adoptium.net.',
          'In the installer options, enable "Set JAVA_HOME variable" and "Add to PATH".',
        ],
        verifyCommand: 'java -version',
        expectedOutput: 'openjdk version "21.0.5"',
      },
      linux: {
        method: 'OpenJDK 21 Package',
        command: 'sudo apt update && sudo apt install -y openjdk-21-jdk',
        steps: [
          'Install the full JDK (not just the JRE) so you have the javac compiler.',
          'Verify java -version and javac -version.',
        ],
        verifyCommand: 'java -version',
        expectedOutput: 'openjdk version "21.0.5"',
      },
    },
    commonPitfalls: [
      'Installing only a JRE lets you run Java programs, but you need the full JDK to compile with javac.',
    ],
  },
  {
    id: 'gh-cli',
    monogram: 'Gh',
    name: 'GitHub CLI',
    category: 'Version Control',
    tagline: 'Create pull requests, clone repos, and manage issues from your terminal.',
    description:
      'GitHub CLI (gh) brings pull requests, issues, and repository cloning directly to your command line, and handles HTTPS authentication cleanly without personal access token headaches.',
    accentBg: 'bg-[#252D29]',
    downloadUrl: 'https://cli.github.com/',
    downloadDisplay: 'cli.github.com/',
    docsUrl: 'https://cli.github.com/manual/',
    docsDisplay: 'cli.github.com/manual/',
    tutorialUrl: 'https://docs.github.com/en/github-cli/github-cli/quickstart',
    tutorialDisplay: 'docs.github.com/.../quickstart',
    verifyCommand: 'gh --version',
    expectedOutput: 'gh version 2.63.x',
    setupTimeMinutes: 3,
    osGuides: {
      macos: {
        method: 'Homebrew',
        command: 'brew install gh',
        steps: [
          'Install GitHub CLI using Homebrew.',
          'Authenticate once with gh auth login and follow the browser prompt.',
        ],
        verifyCommand: 'gh --version',
        expectedOutput: 'gh version 2.63.x',
      },
      windows: {
        method: 'winget',
        command: 'winget install --id GitHub.cli',
        steps: [
          'Run winget install --id GitHub.cli in PowerShell.',
          'Restart your terminal and authenticate with gh auth login.',
        ],
        verifyCommand: 'gh --version',
        expectedOutput: 'gh version 2.63.x',
      },
      linux: {
        method: 'Official apt / dnf Repo',
        command: 'sudo apt update && sudo apt install -y gh',
        steps: [
          'Install gh via your package manager or cli.github.com instructions.',
          'Authenticate via gh auth login.',
        ],
        verifyCommand: 'gh --version',
        expectedOutput: 'gh version 2.63.x',
      },
    },
    commonPitfalls: [
      'Running gh auth login automatically sets up Git credentials so git push works smoothly over HTTPS.',
    ],
  },
];

export const LEARNING_PATHS: LearningPath[] = [
  {
    id: 'first-laptop',
    title: 'New Computer Starter',
    audience: 'First-time programmers & fresh laptops',
    durationLabel: '20 min setup',
    description:
      'The four essential tools to install before your first class or tutorial: an editor, version control, and a dependable scripting language.',
    toolIds: ['vscode', 'git', 'python', 'homebrew'],
  },
  {
    id: 'uic-cli-origins',
    title: 'Classic Ruby Café Quartet',
    audience: 'CS students & CLI explorers',
    durationLabel: '22 min setup',
    description:
      'The four original tools from the UIC CS 341 Ruby Café prototype—everything needed to write scripts, track commits, and build CLI projects.',
    toolIds: ['python', 'ruby', 'git', 'vscode'],
  },
  {
    id: 'fullstack-web',
    title: 'Modern Web & API Roast',
    audience: 'Self-taught devs & project teams',
    durationLabel: '25 min setup',
    description:
      'Set up typed JavaScript, a local relational database, and terminal-native GitHub collaboration for full-stack web apps.',
    toolIds: ['nodejs', 'typescript', 'postgresql', 'gh-cli'],
  },
  {
    id: 'systems-hackathon',
    title: 'CS Coursework & Hackathon Kit',
    audience: 'Hackathon builders & systems courses',
    durationLabel: '30 min setup',
    description:
      'Compile C++ or Java coursework locally and package team prototypes inside reproducible Docker containers.',
    toolIds: ['vscode', 'gcc', 'java', 'docker'],
  },
];
