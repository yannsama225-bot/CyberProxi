# Script PowerShell d'envoi vers GitHub (CyberProxi)
# Lance-le depuis le dossier du projet avec : .\scripts\push-github.ps1

$ErrorActionPreference = "Stop"

Write-Host "=== Envoi de CyberProxi vers GitHub ===" -ForegroundColor Cyan

if (-not (Test-Path ".git")) {
    git init
    git branch -M main
    git remote add origin https://github.com/yannsama225-bot/CyberProxi.git
}

# Vérifie que le dépôt ne contient pas par erreur de fichier secret
if (Test-Path ".env") {
    Write-Warning "Fichier .env détecté (ignoré par .gitignore)."
}

git status
$msg = Read-Host "Message de commit (Entree = 'Mise a jour CyberProxi V1')"
if ([string]::IsNullOrWhiteSpace($msg)) {
    $msg = "Mise a jour CyberProxi V1"
}

git add .
git commit -m $msg
git push -u origin main

Write-Host "Termine ! Verifie ton depot sur GitHub." -ForegroundColor Green
