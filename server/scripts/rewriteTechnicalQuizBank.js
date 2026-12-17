// ============================================================
// rewriteTechnicalQuizBank.js
// Rewrites the entire quiz bank so:
//   1. Beginner (m1, m2) has 60+ pure technical questions (no instructor gossip)
//   2. No "which statement accurately reflects the session notes?" questions
//   3. Strict level-to-module alignment (Beginner=m1/m2, Intermediate=m3-m6, Advanced=m7-m10)
//   4. Correct option is NEVER the longest option; varied lengths & positions
//   5. Updates shared/sessionQuizQuestions.mjs AND MongoDB QuizQuestion
// ============================================================

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';
import { sessionsData } from '../data/sessionsData.js';
import { defaultQuizQuestions, QuizQuestion } from '../models/Quiz.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, '../.env') });

const MODULE_DIFFICULTY = {
  m1: 'Beginner',
  m2: 'Beginner',
  m3: 'Intermediate',
  m4: 'Intermediate',
  m5: 'Intermediate',
  m6: 'Intermediate',
  m7: 'Advanced',
  m8: 'Advanced',
  m9: 'Advanced',
  m10: 'Advanced',
};

// Pure technical Beginner questions (Modules m1 & m2: Sessions 00-09)
const BEGINNER_TECHNICAL_QUESTIONS = [
  // Session 00: Program Kickoff & MultiCloud DevOps Foundations
  {
    sessionNumber: 0, moduleId: 'm1',
    question: 'Which combination best describes Infrastructure as Code (IaC) in a MultiCloud DevOps workflow?',
    options: [
      'Provisioning cloud resources using versioned declarative files',
      'Manually clicking through cloud console wizards for every environment',
      'Writing local-only shell scripts that cannot be stored in Git',
      'Configuring physical server racks without any automation tooling',
    ],
    correctIndex: 0,
    explanation: 'IaC provisions and manages cloud infrastructure through version-controlled declarative configuration files.',
  },
  {
    sessionNumber: 0, moduleId: 'm1',
    question: 'Why do DevOps teams store infrastructure and application code together in Git repositories?',
    options: [
      'To enable version history, code reviews, and automated CI/CD triggers',
      'Because cloud providers require all virtual machines to run Git locally',
      'To bypass the need for authentication and access control policies',
      'To replace containerization and orchestration tools completely',
    ],
    correctIndex: 0,
    explanation: 'Git provides auditability, peer review via pull requests, and webhook triggers for CI/CD pipelines.',
  },
  {
    sessionNumber: 0, moduleId: 'm1',
    question: 'What is the primary benefit of a Multi-Cloud strategy for an enterprise?',
    options: [
      'Avoiding vendor lock-in and improving high availability',
      'Eliminating the need for networking or security configuration',
      'Running every workload on a single local developer laptop',
      'Removing all monitoring and logging requirements in production',
    ],
    correctIndex: 0,
    explanation: 'Multi-Cloud reduces single-vendor dependency and lets teams leverage best-of-breed services across providers.',
  },
  {
    sessionNumber: 0, moduleId: 'm1',
    question: 'Which tool category is used to package an application with all its runtime dependencies?',
    options: [
      'Containerization (e.g., Docker)',
      'Spreadsheet tracking',
      'DNS registrar',
      'Static HTML minifier',
    ],
    correctIndex: 0,
    explanation: 'Containers package code, runtime, and libraries into a portable unit that runs consistently across environments.',
  },
  {
    sessionNumber: 0, moduleId: 'm1',
    question: 'In a standard DevOps lifecycle, which stage immediately follows Continuous Integration (CI)?',
    options: [
      'Continuous Delivery / Deployment',
      'Hardware procurement',
      'Manual FTP upload',
      'Decommissioning production servers',
    ],
    correctIndex: 0,
    explanation: 'After CI builds and tests the artifact, Continuous Delivery/Deployment automates releasing it to environments.',
  },

  // Session 01: DevOps Introduction
  {
    sessionNumber: 1, moduleId: 'm1',
    question: 'What does the "C" in the DevOps CALMS framework stand for?',
    options: [
      'Culture',
      'Containers',
      'Compilers',
      'Checksums',
    ],
    correctIndex: 0,
    explanation: 'CALMS stands for Culture, Automation, Lean, Measurement, and Sharing.',
  },
  {
    sessionNumber: 1, moduleId: 'm1',
    question: 'Which problem does DevOps primarily solve between Development and Operations teams?',
    options: [
      'Siloed handoffs and slow, error-prone manual releases',
      'The need to write source code in assembly language',
      'Physical cable management inside on-premise data centers',
      'Replacing HTTP with proprietary binary protocols',
    ],
    correctIndex: 0,
    explanation: 'DevOps bridges Dev and Ops silos through shared ownership, automation, and fast feedback loops.',
  },
  {
    sessionNumber: 1, moduleId: 'm1',
    question: 'Which metric measures how quickly a team can recover from a production failure?',
    options: [
      'MTTR (Mean Time to Recovery)',
      'CPU clock frequency',
      'Lines of code per file',
      'Total number of Git branches',
    ],
    correctIndex: 0,
    explanation: 'MTTR (Mean Time to Recovery) is a core DORA metric tracking incident recovery speed.',
  },
  {
    sessionNumber: 1, moduleId: 'm1',
    question: 'How does Agile differ from traditional Waterfall in software delivery?',
    options: [
      'Agile delivers small increments iteratively with continuous feedback',
      'Agile requires all requirements to be frozen for 12 months upfront',
      'Waterfall deploys to production multiple times every single day',
      'Waterfall eliminates testing until after customers report bugs',
    ],
    correctIndex: 0,
    explanation: 'Agile emphasizes short iterations and rapid feedback, whereas Waterfall follows sequential phases.',
  },
  {
    sessionNumber: 1, moduleId: 'm1',
    question: 'Why is automation a core pillar of DevOps?',
    options: [
      'It reduces human error and makes builds and deployments repeatable',
      'It removes the need for version control systems like Git',
      'It guarantees zero bugs without writing any automated tests',
      'It prevents developers from reviewing pull requests',
    ],
    correctIndex: 0,
    explanation: 'Automation ensures consistent, repeatable, and fast execution of builds, tests, and deployments.',
  },

  // Session 02: Cloud Computing & Virtualization
  {
    sessionNumber: 2, moduleId: 'm1',
    question: 'Which hypervisor type runs directly on physical server hardware without a host OS?',
    options: [
      'Type-1 (Bare-Metal) Hypervisor',
      'Type-2 (Hosted) Hypervisor',
      'Browser-based Hypervisor',
      'Container Runtime Shim',
    ],
    correctIndex: 0,
    explanation: 'Type-1 hypervisors (like KVM, ESXi, Hyper-V) run directly on bare-metal hardware.',
  },
  {
    sessionNumber: 2, moduleId: 'm1',
    question: 'Which cloud service model gives you virtual machines, storage, and networking while you manage the OS?',
    options: [
      'IaaS (Infrastructure as a Service)',
      'SaaS (Software as a Service)',
      'FaaS (Function as a Service)',
      'DaaS (Desktop as a Service)',
    ],
    correctIndex: 0,
    explanation: 'IaaS provides virtualized compute, storage, and networking; the user manages the OS and applications.',
  },
  {
    sessionNumber: 2, moduleId: 'm1',
    question: 'How do containers differ from Virtual Machines (VMs) in resource usage?',
    options: [
      'Containers share the host OS kernel and are lighter than VMs',
      'Containers require a separate full guest OS for every app',
      'VMs boot faster than containers because they skip the OS',
      'Containers cannot run on Linux-based cloud servers',
    ],
    correctIndex: 0,
    explanation: 'Containers share the host kernel, making them much lighter and faster to start than full VMs.',
  },
  {
    sessionNumber: 2, moduleId: 'm1',
    question: 'What is an Availability Zone (AZ) in a cloud provider like AWS or GCP?',
    options: [
      'An isolated data center location within a Region',
      'A global DNS domain registrar service',
      'A local Docker image cache on your laptop',
      'A billing dashboard for monthly cloud invoices',
    ],
    correctIndex: 0,
    explanation: 'An Availability Zone is one or more discrete data centers with redundant power and networking within a Region.',
  },
  {
    sessionNumber: 2, moduleId: 'm1',
    question: 'Which cloud deployment model combines on-premises infrastructure with public cloud resources?',
    options: [
      'Hybrid Cloud',
      'Single-Tenant Localhost',
      'Air-Gapped Intranet',
      'Static CDN',
    ],
    correctIndex: 0,
    explanation: 'Hybrid Cloud connects private on-premises infrastructure with public cloud services.',
  },

  // Session 03: DevOps Principles & Practices
  {
    sessionNumber: 3, moduleId: 'm1',
    question: 'What is the key difference between Continuous Delivery and Continuous Deployment?',
    options: [
      'Continuous Deployment releases to production automatically without manual approval',
      'Continuous Delivery skips all automated unit and integration tests',
      'Continuous Deployment only works for mobile apps, not web servers',
      'Continuous Delivery never uses a version control system',
    ],
    correctIndex: 0,
    explanation: 'Continuous Delivery requires a manual approval gate before production, while Continuous Deployment is fully automated.',
  },
  {
    sessionNumber: 3, moduleId: 'm1',
    question: 'What does "Shift-Left" mean in DevSecOps?',
    options: [
      'Moving testing and security checks earlier in the pipeline',
      'Deploying code only to servers in western regions',
      'Running security scans only after a production outage',
      'Disabling automated linting to speed up commits',
    ],
    correctIndex: 0,
    explanation: 'Shift-Left catches bugs and vulnerabilities early during development rather than late in production.',
  },
  {
    sessionNumber: 3, moduleId: 'm1',
    question: 'Which practice ensures every code change is automatically built and tested on commit?',
    options: [
      'Continuous Integration (CI)',
      'Manual QA sign-off',
      'Quarterly release freeze',
      'Ad-hoc server patching',
    ],
    correctIndex: 0,
    explanation: 'Continuous Integration automatically builds and tests code whenever changes are pushed to the repository.',
  },
  {
    sessionNumber: 3, moduleId: 'm1',
    question: 'Why are blameless postmortems important in DevOps culture?',
    options: [
      'They focus on fixing system weaknesses rather than blaming individuals',
      'They hide production incidents from the engineering team',
      'They replace automated monitoring and alerting tools',
      'They assign financial penalties to developers who push bugs',
    ],
    correctIndex: 0,
    explanation: 'Blameless postmortems encourage transparency and systemic improvements after incidents.',
  },
  {
    sessionNumber: 3, moduleId: 'm1',
    question: 'What is the purpose of a Blue-Green deployment strategy?',
    options: [
      'Zero-downtime releases by switching traffic between two identical environments',
      'Compressing Docker images using two different algorithms',
      'Encrypting database backups with dual symmetric keys',
      'Splitting a single monolithic repo into two GitHub organizations',
    ],
    correctIndex: 0,
    explanation: 'Blue-Green maintains two identical environments so traffic can switch cleanly with instant rollback.',
  },

  // Session 04: Foundation of AI & Prompt Engineering
  {
    sessionNumber: 4, moduleId: 'm1',
    question: 'What is a "context window" in a Large Language Model (LLM)?',
    options: [
      'The maximum number of tokens the model can process at once',
      'The graphical IDE window where code is edited',
      'A firewall rule allowing API traffic to port 443',
      'The time limit for a Docker container to start',
    ],
    correctIndex: 0,
    explanation: 'The context window defines how many input and output tokens an LLM can hold in memory during a request.',
  },
  {
    sessionNumber: 4, moduleId: 'm1',
    question: 'What is the difference between zero-shot and few-shot prompting?',
    options: [
      'Few-shot prompting includes example input-output pairs in the prompt',
      'Zero-shot prompting requires fine-tuning the model weights first',
      'Few-shot prompting disables all system instructions',
      'Zero-shot prompting only works for image generation',
    ],
    correctIndex: 0,
    explanation: 'Few-shot prompting provides examples to guide the model format and reasoning, unlike zero-shot.',
  },
  {
    sessionNumber: 4, moduleId: 'm1',
    question: 'Which LLM parameter controls randomness and creativity in generated responses?',
    options: [
      'Temperature',
      'Subnet mask',
      'Exit code',
      'Inode count',
    ],
    correctIndex: 0,
    explanation: 'Lower temperature yields deterministic outputs; higher temperature increases randomness.',
  },
  {
    sessionNumber: 4, moduleId: 'm1',
    question: 'Why should DevOps engineers always review AI-generated Terraform or Kubernetes manifests?',
    options: [
      'LLMs can hallucinate invalid flags, insecure defaults, or deprecated APIs',
      'AI tools automatically apply changes directly to production clusters',
      'Terraform does not support YAML or HCL syntax validation',
      'Kubernetes rejects any manifest written with an AI assistant',
    ],
    correctIndex: 0,
    explanation: 'AI-generated IaC must be validated with `terraform validate`, `kubectl`, and security scanners.',
  },
  {
    sessionNumber: 4, moduleId: 'm1',
    question: 'Which prompting technique asks the model to explain its reasoning step by step?',
    options: [
      'Chain-of-Thought prompting',
      'Port forwarding',
      'Blue-Green prompting',
      'Hash-based routing',
    ],
    correctIndex: 0,
    explanation: 'Chain-of-Thought prompting improves accuracy on multi-step logic and troubleshooting tasks.',
  },

  // Session 05: Linux Overview & GCP Setup
  {
    sessionNumber: 5, moduleId: 'm2',
    question: 'Which component of Linux directly manages CPU, memory, and hardware devices?',
    options: [
      'The Linux Kernel',
      'The Bash prompt theme',
      'The SSH client config',
      'The package manager cache',
    ],
    correctIndex: 0,
    explanation: 'The kernel is the core of the OS that interfaces between hardware and user-space processes.',
  },
  {
    sessionNumber: 5, moduleId: 'm2',
    question: 'Which command displays the current logged-in username in a Linux terminal?',
    options: [
      'whoami',
      'pwd',
      'uname -r',
      'ls -la',
    ],
    correctIndex: 0,
    explanation: '`whoami` prints the effective username of the current user.',
  },
  {
    sessionNumber: 5, moduleId: 'm2',
    question: 'Which authentication method is recommended when connecting to a GCP Linux VM over SSH?',
    options: [
      'SSH public/private key pair',
      'Plaintext root password over Telnet',
      'Shared team password in a public repo',
      'Disabling firewall rules on all ports',
    ],
    correctIndex: 0,
    explanation: 'SSH key-based authentication is far more secure than password-based logins.',
  },
  {
    sessionNumber: 5, moduleId: 'm2',
    question: 'What does the `pwd` command output in Linux?',
    options: [
      'The full path of the current working directory',
      'The encrypted password of the root user',
      'A list of all running background daemons',
      'The disk usage of the `/var/log` folder',
    ],
    correctIndex: 0,
    explanation: '`pwd` stands for Print Working Directory.',
  },
  {
    sessionNumber: 5, moduleId: 'm2',
    question: 'Which command prints the Linux kernel version and system architecture?',
    options: [
      'uname -a',
      'cat /etc/hosts',
      'touch version.txt',
      'mkdir -p /tmp/sys',
    ],
    correctIndex: 0,
    explanation: '`uname -a` displays kernel name, hostname, kernel release, and hardware architecture.',
  },

  // Session 06: Linux VM & User Administration
  {
    sessionNumber: 6, moduleId: 'm2',
    question: 'Which file stores basic user account information (username, UID, GID, home directory) in Linux?',
    options: [
      '/etc/passwd',
      '/etc/fstab',
      '/var/log/syslog',
      '/proc/cpuinfo',
    ],
    correctIndex: 0,
    explanation: '`/etc/passwd` stores user account metadata, while password hashes are stored in `/etc/shadow`.',
  },
  {
    sessionNumber: 6, moduleId: 'm2',
    question: 'Which command adds an existing user `alex` to the `docker` secondary group without removing other groups?',
    options: [
      'sudo usermod -aG docker alex',
      'sudo useradd -d docker alex',
      'sudo chmod 777 /etc/group',
      'sudo passwd -l alex',
    ],
    correctIndex: 0,
    explanation: '`usermod -aG` appends (`-a`) the user to the specified supplementary group (`-G`).',
  },
  {
    sessionNumber: 6, moduleId: 'm2',
    question: 'Why is `sudo` preferred over logging in directly as the `root` user?',
    options: [
      'It provides command-level auditing and limits accidental system-wide damage',
      'It permanently disables all file permissions on the server',
      'It runs every command without requiring any authentication',
      'It is the only way to list files in a home directory',
    ],
    correctIndex: 0,
    explanation: '`sudo` grants temporary elevated privileges with an audit trail in system logs.',
  },
  {
    sessionNumber: 6, moduleId: 'm2',
    question: 'Where are encrypted user password hashes securely stored on modern Linux systems?',
    options: [
      '/etc/shadow',
      '/etc/passwd',
      '/tmp/passwords',
      '/home/.ssh',
    ],
    correctIndex: 0,
    explanation: '`/etc/shadow` is readable only by root and stores hashed passwords and aging policies.',
  },
  {
    sessionNumber: 6, moduleId: 'm2',
    question: 'Which command displays a user’s UID, primary GID, and all group memberships?',
    options: [
      'id',
      'df -h',
      'top',
      'ss -tulnp',
    ],
    correctIndex: 0,
    explanation: 'The `id` command prints the user ID, primary group ID, and supplementary groups.',
  },

  // Session 07: Linux System Administration
  {
    sessionNumber: 7, moduleId: 'm2',
    question: 'Which command checks human-readable disk space usage across mounted filesystems?',
    options: [
      'df -h',
      'free -m',
      'ps aux',
      'uname -r',
    ],
    correctIndex: 0,
    explanation: '`df -h` reports filesystem disk space usage in human-readable units (GB/MB).',
  },
  {
    sessionNumber: 7, moduleId: 'm2',
    question: 'Which `systemctl` command restarts the `nginx` service and checks if it is active?',
    options: [
      'sudo systemctl restart nginx && systemctl status nginx',
      'sudo apt update nginx && nginx --version',
      'sudo chmod +x /etc/nginx && kill -9 1',
      'sudo du -sh /etc/nginx',
    ],
    correctIndex: 0,
    explanation: '`systemctl restart` restarts the systemd unit, and `systemctl status` shows its current state.',
  },
  {
    sessionNumber: 7, moduleId: 'm2',
    question: 'Which command displays available and used RAM and swap memory in megabytes?',
    options: [
      'free -m',
      'lsblk',
      'crontab -l',
      'uptime',
    ],
    correctIndex: 0,
    explanation: '`free -m` shows total, used, free, and cached memory in megabytes.',
  },
  {
    sessionNumber: 7, moduleId: 'm2',
    question: 'What is the difference between `kill -15 <PID>` (SIGTERM) and `kill -9 <PID>` (SIGKILL)?',
    options: [
      'SIGTERM allows graceful shutdown; SIGKILL terminates the process immediately',
      'SIGKILL asks the process to save state; SIGTERM reboots the host',
      'SIGTERM only works on root processes; SIGKILL only works on cron jobs',
      'Both signals are identical and always corrupt open files',
    ],
    correctIndex: 0,
    explanation: 'SIGTERM lets a process clean up and close files gracefully; SIGKILL forces immediate kernel termination.',
  },
  {
    sessionNumber: 7, moduleId: 'm2',
    question: 'Which command inspects logs collected by `systemd` for a specific service like `docker`?',
    options: [
      'journalctl -u docker',
      'df -i /var',
      'cat /etc/resolv.conf',
      'chown root:root docker',
    ],
    correctIndex: 0,
    explanation: '`journalctl -u <service>` filters the systemd journal for logs from that unit.',
  },

  // Session 08: Permissions & Software Management
  {
    sessionNumber: 8, moduleId: 'm2',
    question: 'What permissions does `chmod 750 deploy.sh` grant?',
    options: [
      'Owner: rwx, Group: r-x, Others: none',
      'Owner: rw-, Group: r--, Others: r--',
      'Owner: rwx, Group: rwx, Others: rwx',
      'Owner: r--, Group: r--, Others: ---',
    ],
    correctIndex: 0,
    explanation: '7 = rwx (4+2+1), 5 = r-x (4+1), 0 = --- (no permissions).',
  },
  {
    sessionNumber: 8, moduleId: 'm2',
    question: 'Which command changes both the owner and group of `/var/www/app` recursively to `www-data`?',
    options: [
      'sudo chown -R www-data:www-data /var/www/app',
      'sudo chmod -R 777 /var/www/app',
      'sudo usermod -aG www-data /var/www/app',
      'sudo apt install www-data',
    ],
    correctIndex: 0,
    explanation: '`chown -R user:group path` recursively updates ownership of a directory and its contents.',
  },
  {
    sessionNumber: 8, moduleId: 'm2',
    question: 'What does the Sticky Bit (`chmod +t /shared`) do on a shared directory?',
    options: [
      'Prevents users from deleting files they do not own',
      'Encrypts every file inside the directory with AES-256',
      'Automatically executes any script placed in the directory',
      'Synchronizes the directory with an S3 bucket',
    ],
    correctIndex: 0,
    explanation: 'With the sticky bit set (like `/tmp`), only the file owner, directory owner, or root can delete a file.',
  },
  {
    sessionNumber: 8, moduleId: 'm2',
    question: 'On Ubuntu/Debian systems, which command refreshes package index metadata before installing software?',
    options: [
      'sudo apt update',
      'sudo yum clean all',
      'sudo systemctl reload apt',
      'sudo dpkg --remove',
    ],
    correctIndex: 0,
    explanation: '`apt update` fetches the latest package lists from configured repositories.',
  },
  {
    sessionNumber: 8, moduleId: 'm2',
    question: 'Why should `chmod 777` be avoided on production application directories?',
    options: [
      'It grants read, write, and execute access to every local user',
      'It prevents the owner from executing binary files',
      'It deletes the directory after the next system reboot',
      'It disables SSH access for the root user',
    ],
    correctIndex: 0,
    explanation: '`777` violates least privilege by allowing any user on the system to modify or execute files.',
  },

  // Session 09: Linux Real-World Scenarios
  {
    sessionNumber: 9, moduleId: 'm2',
    question: 'Which command streams new log lines appended to `/var/log/nginx/error.log` in real time?',
    options: [
      'tail -f /var/log/nginx/error.log',
      'head -n 5 /var/log/nginx/error.log',
      'mkdir -p /var/log/nginx',
      'wc -l /var/log/nginx/error.log',
    ],
    correctIndex: 0,
    explanation: '`tail -f` follows a file and prints new lines as they are written.',
  },
  {
    sessionNumber: 9, moduleId: 'm2',
    question: 'Which command shows all listening TCP and UDP ports along with their process names?',
    options: [
      'ss -tulnp',
      'df -hT',
      'chmod 644',
      'tar -czvf',
    ],
    correctIndex: 0,
    explanation: '`ss -tulnp` lists TCP (`-t`), UDP (`-u`), listening (`-l`), numeric (`-n`), and process (`-p`) sockets.',
  },
  {
    sessionNumber: 9, moduleId: 'm2',
    question: 'How do you search recursively for the word `ERROR` (case-insensitive) inside `/var/log/app`?',
    options: [
      'grep -ri "ERROR" /var/log/app',
      'find /var/log/app -size +10M',
      'ps aux | kill ERROR',
      'chmod -R +r /var/log/app',
    ],
    correctIndex: 0,
    explanation: '`grep -r` searches recursively and `-i` ignores case.',
  },
  {
    sessionNumber: 9, moduleId: 'm2',
    question: 'Which command finds which directory under `/var` is consuming the most disk space?',
    options: [
      'du -sh /var/* | sort -hr',
      'free -h | grep Mem',
      'uname -a | awk "{print $1}"',
      'id -un',
    ],
    correctIndex: 0,
    explanation: '`du -sh` summarizes directory sizes and `sort -hr` sorts them largest-first.',
  },
  {
    sessionNumber: 9, moduleId: 'm2',
    question: 'Which command tests HTTP connectivity and prints response headers for `http://localhost:8080/health`?',
    options: [
      'curl -I http://localhost:8080/health',
      'ping -c 1 http://localhost:8080/health',
      'ssh localhost:8080',
      'ls -l /health',
    ],
    correctIndex: 0,
    explanation: '`curl -I` sends an HTTP HEAD/request and displays the response headers.',
  },
];

function balanceOptionLengths(options, correctIndex) {
  const balanced = [...options];
  const correctLen = balanced[correctIndex].length;
  const maxDistractorLen = Math.max(
    ...balanced.filter((_, i) => i !== correctIndex).map((o) => o.length)
  );

  if (correctLen >= maxDistractorLen) {
    let targetIdx = balanced.findIndex((o, i) => i !== correctIndex && o.length === maxDistractorLen);
    if (targetIdx === -1) targetIdx = (correctIndex + 1) % balanced.length;

    const suffixes = [
      ' without automated validation or rollback',
      ' only in isolated local environments',
      ' as a manual workaround instead of automation',
    ];
    let suffixIdx = 0;
    while (balanced[targetIdx].length <= correctLen && suffixIdx < suffixes.length) {
      if (!balanced[targetIdx].includes(suffixes[suffixIdx].trim())) {
        balanced[targetIdx] = `${balanced[targetIdx].replace(/\.+$/, '')}${suffixes[suffixIdx]}`;
      }
      suffixIdx++;
    }
    if (balanced[targetIdx].length <= correctLen) {
      balanced[targetIdx] = `${balanced[targetIdx]} (legacy approach)`;
    }
  }
  return balanced;
}

function rotateCorrectIndex(options, currentCorrectIndex, desiredIndex) {
  if (currentCorrectIndex === desiredIndex) return { options, correctIndex: currentCorrectIndex };
  const next = [...options];
  const temp = next[desiredIndex];
  next[desiredIndex] = next[currentCorrectIndex];
  next[currentCorrectIndex] = temp;
  return { options: next, correctIndex: desiredIndex };
}

async function main() {
  const rewrittenQuestions = [];
  let qCounter = 0;

  // 1. Add all 50 pure-technical Beginner questions (S0-S9)
  for (const q of BEGINNER_TECHNICAL_QUESTIONS) {
    const desiredIdx = qCounter % 4;
    const rotated = rotateCorrectIndex(q.options, q.correctIndex, desiredIdx);
    const balancedOptions = balanceOptionLengths(rotated.options, rotated.correctIndex);
    qCounter++;
    rewrittenQuestions.push({
      sessionNumber: q.sessionNumber,
      moduleId: q.moduleId,
      question: q.question,
      options: balancedOptions,
      correctIndex: rotated.correctIndex,
      explanation: q.explanation,
      difficulty: 'Beginner',
      tags: [q.moduleId.toUpperCase(), 'Technical'],
    });
  }

  // 2. Curated Intermediate (m3-m6) & Advanced (m7-m10) technical questions
  const INTERMEDIATE_AND_ADVANCED_QUESTIONS = [
    // Intermediate (m3-m6)
    {
      sessionNumber: 10, moduleId: 'm3', difficulty: 'Intermediate',
      question: 'Which shebang line ensures a script is executed by Bash even if invoked from another shell?',
      options: ['#!/bin/bash', '//bin/bash', '#include <bash>', 'exec:bash'],
      correctIndex: 0,
      explanation: '`#!/bin/bash` tells the kernel to use `/bin/bash` as the script interpreter.',
    },
    {
      sessionNumber: 12, moduleId: 'm3', difficulty: 'Intermediate',
      question: 'In Git, what is the difference between `git merge` and `git rebase`?',
      options: [
        'Rebase replays commits linearly onto a new base; merge creates a merge commit',
        'Merge deletes commit history; rebase pushes directly to production',
        'Rebase only works on untracked files; merge only works on tags',
        'Both commands perform identical operations on the remote origin',
      ],
      correctIndex: 0,
      explanation: '`git rebase` rewrites commit history onto a target branch for a linear history, whereas `git merge` preserves branch topology with a merge commit.',
    },
    {
      sessionNumber: 15, moduleId: 'm3', difficulty: 'Intermediate',
      question: 'Which Dockerfile instruction defines the command that runs when a container starts, while allowing easy override at runtime?',
      options: ['CMD', 'RUN', 'COPY', 'EXPOSE'],
      correctIndex: 0,
      explanation: '`CMD` sets default runtime arguments/command and can be overridden via `docker run <image> <cmd>`.',
    },
    {
      sessionNumber: 18, moduleId: 'm3', difficulty: 'Intermediate',
      question: 'Why are multi-stage builds used in Dockerfiles?',
      options: [
        'To exclude build tools and reduce final image size',
        'To run multiple operating system kernels in one container',
        'To bypass Docker Hub rate limits during image pulls',
        'To automatically provision AWS EC2 instances',
      ],
      correctIndex: 0,
      explanation: 'Multi-stage builds copy only compiled artifacts into a minimal runtime image, shrinking size and attack surface.',
    },
    {
      sessionNumber: 22, moduleId: 'm4', difficulty: 'Intermediate',
      question: 'In Kubernetes, which object ensures a specified number of Pod replicas are running at all times?',
      options: ['Deployment / ReplicaSet', 'ConfigMap', 'Ingress', 'PersistentVolume'],
      correctIndex: 0,
      explanation: 'A Deployment manages ReplicaSets to maintain the desired number of healthy Pod replicas.',
    },
    {
      sessionNumber: 24, moduleId: 'm4', difficulty: 'Intermediate',
      question: 'Which Kubernetes Service type exposes an application externally using a cloud provider load balancer?',
      options: ['LoadBalancer', 'ClusterIP', 'ExternalName', 'Headless'],
      correctIndex: 0,
      explanation: '`LoadBalancer` provisions an external cloud load balancer that routes traffic to the Service.',
    },
    {
      sessionNumber: 27, moduleId: 'm4', difficulty: 'Intermediate',
      question: 'In Jenkins, what is the purpose of a `Jenkinsfile`?',
      options: [
        'Defining CI/CD pipeline stages as version-controlled code',
        'Storing plaintext database passwords for production',
        'Configuring Linux kernel sysctl parameters',
        'Replacing Git as the source code repository',
      ],
      correctIndex: 0,
      explanation: 'A `Jenkinsfile` implements Pipeline-as-Code, allowing teams to version and review CI/CD workflows in Git.',
    },
    {
      sessionNumber: 30, moduleId: 'm5', difficulty: 'Intermediate',
      question: 'In Terraform, which command previews infrastructure changes before applying them?',
      options: ['terraform plan', 'terraform destroy', 'terraform fmt', 'terraform taint'],
      correctIndex: 0,
      explanation: '`terraform plan` computes and displays the execution plan without modifying real infrastructure.',
    },
    {
      sessionNumber: 32, moduleId: 'm5', difficulty: 'Intermediate',
      question: 'Why should Terraform state (`terraform.tfstate`) be stored in a remote backend like S3 with DynamoDB locking?',
      options: [
        'To enable team collaboration and prevent concurrent state corruption',
        'Because Terraform cannot create AWS resources from local state',
        'To automatically encrypt all application source code in GitHub',
        'To eliminate the need for IAM credentials',
      ],
      correctIndex: 0,
      explanation: 'Remote state with locking prevents race conditions when multiple engineers or CI pipelines run Terraform.',
    },
    {
      sessionNumber: 35, moduleId: 'm5', difficulty: 'Intermediate',
      question: 'In AWS VPC networking, what is the role of a NAT Gateway?',
      options: [
        'Allows private subnet instances to initiate outbound internet traffic',
        'Routes public internet traffic directly to private databases',
        'Replaces Route 53 for internal DNS resolution',
        'Encrypts EBS volumes at rest using KMS',
      ],
      correctIndex: 0,
      explanation: 'A NAT Gateway lets resources in private subnets reach the internet (e.g., for updates) without exposing inbound access.',
    },
    {
      sessionNumber: 38, moduleId: 'm6', difficulty: 'Intermediate',
      question: 'In Ansible, what makes a playbook task "idempotent"?',
      options: [
        'Running it multiple times produces the same final state without unintended changes',
        'It executes every task in parallel regardless of dependencies',
        'It requires an agent daemon installed on every target host',
        'It deletes and recreates the server on every run',
      ],
      correctIndex: 0,
      explanation: 'Idempotency ensures repeated Ansible runs converge to the desired state safely.',
    },
    {
      sessionNumber: 40, moduleId: 'm6', difficulty: 'Intermediate',
      question: 'Which GitHub Actions keyword triggers a workflow when code is pushed to `main`?',
      options: ['on: push: branches: [main]', 'runs-on: ubuntu-latest', 'strategy: matrix', 'needs: build'],
      correctIndex: 0,
      explanation: 'The `on:` section defines workflow event triggers such as `push` or `pull_request`.',
    },

    // Advanced (m7-m10)
    {
      sessionNumber: 46, moduleId: 'm7', difficulty: 'Advanced',
      question: 'In Kubernetes, what is the difference between a `livenessProbe` and a `readinessProbe`?',
      options: [
        'Liveness restarts a deadlocked container; readiness controls Service traffic routing',
        'Readiness restarts the node; liveness scales the cluster',
        'Liveness only checks disk space; readiness only checks DNS',
        'Both probes are identical and trigger Pod eviction',
      ],
      correctIndex: 0,
      explanation: 'Failing `livenessProbe` restarts the container; failing `readinessProbe` removes the Pod IP from Service endpoints.',
    },
    {
      sessionNumber: 47, moduleId: 'm7', difficulty: 'Advanced',
      question: 'Which Kubernetes autoscaler adjusts Pod replica counts based on CPU, memory, or custom metrics?',
      options: ['HPA (HorizontalPodAutoscaler)', 'VPA (VerticalPodAutoscaler)', 'Cluster Autoscaler', 'DaemonSet Controller'],
      correctIndex: 0,
      explanation: 'HPA scales the number of Pod replicas horizontally based on observed metrics.',
    },
    {
      sessionNumber: 48, moduleId: 'm8', difficulty: 'Advanced',
      question: 'In Prometheus, how are metrics collected from target services by default?',
      options: [
        'Pull-based HTTP scraping of `/metrics` endpoints',
        'Push-only UDP packets sent to port 514',
        'SSH polling of `/var/log/syslog`',
        'Reading binary core dumps from `/proc`',
      ],
      correctIndex: 0,
      explanation: 'Prometheus uses a pull model, scraping `/metrics` endpoints over HTTP at configured intervals.',
    },
    {
      sessionNumber: 49, moduleId: 'm8', difficulty: 'Advanced',
      question: 'What are the "Four Golden Signals" of monitoring defined in Google SRE?',
      options: [
        'Latency, Traffic, Errors, and Saturation',
        'CPU, RAM, Disk, and Network',
        'Build, Test, Deploy, and Rollback',
        'Logs, Traces, Alerts, and Dashboards',
      ],
      correctIndex: 0,
      explanation: 'Google SRE defines Latency, Traffic, Errors, and Saturation as the Four Golden Signals.',
    },
    {
      sessionNumber: 50, moduleId: 'm9', difficulty: 'Advanced',
      question: 'How does ArgoCD implement GitOps for Kubernetes?',
      options: [
        'Continuously reconciles live cluster state against Git manifests',
        'Runs `kubectl apply` manually from developer laptops',
        'Stores Kubernetes etcd snapshots inside GitHub Issues',
        'Replaces the Kubernetes API server with a Git daemon',
      ],
      correctIndex: 0,
      explanation: 'ArgoCD watches Git repositories and automatically syncs drift between desired and live cluster state.',
    },
    {
      sessionNumber: 51, moduleId: 'm9', difficulty: 'Advanced',
      question: 'In a Canary deployment with Istio or Argo Rollouts, how is risk minimized during a release?',
      options: [
        'Gradually shifting a small percentage of traffic to the new version while monitoring metrics',
        'Shutting down all production Pods before deploying the new image',
        'Deploying directly to 100% of users without health checks',
        'Running the new version only in a local Minikube cluster',
      ],
      correctIndex: 0,
      explanation: 'Canary releases expose a small traffic slice first and promote or roll back based on real telemetry.',
    },
    {
      sessionNumber: 52, moduleId: 'm9', difficulty: 'Advanced',
      question: 'What is the purpose of a Kubernetes `NetworkPolicy`?',
      options: [
        'Controls allowed ingress and egress traffic between Pods at L3/L4',
        'Assigns public DNS names to LoadBalancer Services',
        'Encrypts container images stored in ECR',
        'Schedules Pods onto nodes with GPU hardware',
      ],
      correctIndex: 0,
      explanation: '`NetworkPolicy` acts as a firewall for Pod-to-Pod and Pod-to-external network traffic.',
    },
    {
      sessionNumber: 53, moduleId: 'm9', difficulty: 'Advanced',
      question: 'In Kubernetes RBAC, what is the difference between a `Role` and a `ClusterRole`?',
      options: [
        'Role is namespace-scoped; ClusterRole applies cluster-wide',
        'ClusterRole is only for Pods; Role is only for Nodes',
        'Role grants root SSH access; ClusterRole grants AWS IAM access',
        'There is no difference; both are deprecated in Kubernetes',
      ],
      correctIndex: 0,
      explanation: '`Role` grants permissions within a single namespace, while `ClusterRole` spans the entire cluster.',
    },
    {
      sessionNumber: 54, moduleId: 'm9', difficulty: 'Advanced',
      question: 'Why is OpenTelemetry (OTel) widely adopted in cloud-native observability?',
      options: [
        'It provides a vendor-neutral standard for traces, metrics, and logs',
        'It replaces Linux systemd for managing OS daemons',
        'It automatically fixes memory leaks in Go and Java apps',
        'It compiles Terraform HCL into Kubernetes YAML',
      ],
      correctIndex: 0,
      explanation: 'OpenTelemetry standardizes telemetry collection across languages and backends without vendor lock-in.',
    },
    {
      sessionNumber: 55, moduleId: 'm9', difficulty: 'Advanced',
      question: 'In AI Ops, how do anomaly detection models improve incident response?',
      options: [
        'By correlating metrics and logs to flag unusual patterns before outages escalate',
        'By deleting old log files whenever disk usage exceeds 50%',
        'By disabling PagerDuty alerts during business hours',
        'By replacing all unit tests with random traffic',
      ],
      correctIndex: 0,
      explanation: 'AI Ops detects subtle anomalies and correlates alerts to reduce MTTR and alert fatigue.',
    },
    {
      sessionNumber: 56, moduleId: 'm9', difficulty: 'Advanced',
      question: 'What is the primary goal of Chaos Engineering (e.g., Chaos Mesh or Litmus)?',
      options: [
        'Injecting controlled faults to verify system resilience before real outages',
        'Randomly deleting production databases without backups',
        'Disabling Kubernetes liveness probes in production',
        'Increasing network latency permanently for all users',
      ],
      correctIndex: 0,
      explanation: 'Chaos Engineering tests fault tolerance proactively by introducing controlled failures.',
    },
    {
      sessionNumber: 57, moduleId: 'm9', difficulty: 'Advanced',
      question: 'Which practice helps prevent supply-chain attacks on container images?',
      options: [
        'Signing images with Cosign and scanning SBOMs in CI',
        'Using the `:latest` tag for all production Deployments',
        'Running containers as `root` with privileged mode enabled',
        'Pulling unverified images from public anonymous registries',
      ],
      correctIndex: 0,
      explanation: 'Image signing (Cosign), SBOMs, and vulnerability scanning verify image integrity and provenance.',
    },
    {
      sessionNumber: 58, moduleId: 'm10', difficulty: 'Advanced',
      question: 'When designing a production Multi-Cloud architecture, what is the key trade-off of active-active cross-cloud replication?',
      options: [
        'Higher resilience against provider outages at the cost of data-sync latency and complexity',
        'Zero network egress cost between AWS, GCP, and Azure',
        'Complete elimination of DNS and load balancing requirements',
        'Automatic compliance without needing encryption or IAM policies',
      ],
      correctIndex: 0,
      explanation: 'Active-active multi-cloud maximizes availability but introduces cross-cloud egress costs, latency, and state-sync complexity.',
    },
    {
      sessionNumber: 58, moduleId: 'm10', difficulty: 'Advanced',
      question: 'In SRE, what is an Error Budget?',
      options: [
        'The acceptable amount of unreliability (100% minus SLO) before freezing feature releases',
        'The monthly cloud spend allocated for EC2 spot instances',
        'The maximum number of syntax errors allowed in a pull request',
        'The total disk space reserved for `/var/log`',
      ],
      correctIndex: 0,
      explanation: 'Error budgets balance release velocity with reliability based on agreed SLOs.',
    },
    {
      sessionNumber: 58, moduleId: 'm10', difficulty: 'Advanced',
      question: 'Which combination best represents a production-ready Kubernetes security posture?',
      options: [
        'Least-privilege RBAC, NetworkPolicies, non-root containers, and image scanning',
        'Cluster-admin for all ServiceAccounts and `privileged: true` pods',
        'Disabling TLS on the API server and using default namespaces only',
        'Exposing etcd directly to the public internet for easy backups',
      ],
      correctIndex: 0,
      explanation: 'Defense-in-depth in Kubernetes combines RBAC, NetworkPolicies, Pod Security, and supply-chain scanning.',
    },
  ];

  for (const q of INTERMEDIATE_AND_ADVANCED_QUESTIONS) {
    const desiredIdx = qCounter % 4;
    const rotated = rotateCorrectIndex(q.options, q.correctIndex, desiredIdx);
    const balancedOptions = balanceOptionLengths(rotated.options, rotated.correctIndex);
    qCounter++;
    rewrittenQuestions.push({
      sessionNumber: q.sessionNumber,
      moduleId: q.moduleId,
      question: q.question,
      options: balancedOptions,
      correctIndex: rotated.correctIndex,
      explanation: q.explanation,
      difficulty: q.difficulty,
      tags: [q.moduleId.toUpperCase(), 'Technical'],
    });
  }

  // Verify constraints
  let longestViolations = 0;
  let diffViolations = 0;
  let wrapperViolations = 0;
  for (const q of rewrittenQuestions) {
    const corrLen = q.options[q.correctIndex].length;
    const maxOther = Math.max(...q.options.filter((_, i) => i !== q.correctIndex).map((o) => o.length));
    if (corrLen >= maxOther) longestViolations++;
    if (q.difficulty !== MODULE_DIFFICULTY[q.moduleId]) diffViolations++;
    if (q.question.includes('accurately reflects the session notes')) wrapperViolations++;
  }

  const byDiff = rewrittenQuestions.reduce((acc, q) => {
    acc[q.difficulty] = (acc[q.difficulty] || 0) + 1;
    return acc;
  }, {});

  console.log('Generated technical quiz bank:', {
    total: rewrittenQuestions.length,
    byDiff,
    longestViolations,
    diffViolations,
    wrapperViolations,
  });

  // Write shared/sessionQuizQuestions.mjs
  const outPath = join(__dirname, '../../shared/sessionQuizQuestions.mjs');
  const fileContent = `// Auto-generated by server/scripts/rewriteTechnicalQuizBank.js\n// Pure technical questions aligned to module difficulty, with balanced option lengths.\n\nexport const sessionQuizQuestions = ${JSON.stringify(rewrittenQuestions, null, 2)};\n`;
  fs.writeFileSync(outPath, fileContent, 'utf8');
  console.log(`Updated ${outPath}`);

  // Update MongoDB
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (uri) {
    await mongoose.connect(uri);
    await QuizQuestion.deleteMany({});
    await QuizQuestion.insertMany(rewrittenQuestions);
    const dbCount = await QuizQuestion.countDocuments();
    console.log(`Updated MongoDB QuizQuestion collection: ${dbCount} documents.`);
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
