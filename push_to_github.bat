@echo off
chcp 65001 >nul
title Đẩy Website Khảo Sát AI Lập Trình Lên GitHub
color 0B

echo ===========================================================================
echo   CONG CU DAY WEBSITE KHAO SAT AI & TU HOC LAP TRINH LEN GITHUB PAGES
echo ===========================================================================
echo.

where git >nul 2>nul
if %ERRORLEVEL% neq 0 (
    color 0C
    echo [LOI] May tinh cua ban chua cai dat Git!
    echo Vui long tai va cai dat Git tai: https://git-scm.com/downloads
    pause
    exit /b 1
)

echo [1/5] Kiem tra cau hinh Git...
git config user.name >nul 2>nul
if %ERRORLEVEL% neq 0 (
    set /p GIT_NAME="Nhap Ho Ten Git (vi du: Nguyen Van A): "
    set /p GIT_EMAIL="Nhap Email GitHub cua ban: "
    git config --global user.name "%GIT_NAME%"
    git config --global user.email "%GIT_EMAIL%"
)

echo.
echo [2/5] Nhap duong dan GitHub Repository:
echo - Neu chua co repo, hay vao https://github.com/new tao repo Public (vi du: ai-coding-survey)
echo - Copy link HTTPS co dang: https://github.com/ten-tai-khoan/ai-coding-survey.git
echo.
set /p REPO_URL="Dan link Repository GitHub vao day roi nhan Enter: "

if "%REPO_URL%"=="" (
    color 0C
    echo [LOI] Ban chua nhap link GitHub Repository!
    pause
    exit /b 1
)

echo.
echo [3/5] Kiem tra va dong goi commit moi nhat...
if not exist .git (
    git init
)
git branch -M main
git add .
git diff --cached --quiet
if %ERRORLEVEL% neq 0 (
    git commit -m "Cap nhat website khao sat AI tu hoc lap trinh & Google Sheets"
) else (
    echo Khong co thay doi moi can commit, giu nguyen commit hien tai.
)

echo.
echo [4/5] Ket noi voi GitHub Remote...
git remote remove origin >nul 2>nul
git remote add origin "%REPO_URL%"

echo.
echo [5/5] Dang day code len GitHub (git push -u origin main)...
git push -u origin main

if %ERRORLEVEL% equ 0 (
    color 0A
    echo.
    echo ===========================================================================
    echo                  DA DAY THANH CONG LEN GITHUB!
    echo ===========================================================================
    echo.
    echo [CACH BAT GITHUB PAGES DE LAY LINK KHAO SAT ONLINE MIEN PHI]:
    echo 1. Mo Repository cua ban tren trinh duyet GitHub.
    echo 2. Vao tab "Settings" -^> chon muc "Pages" o cot ben trai.
    echo 3. Tai phan "Branch": chon "main" va thu muc "/(root)", roi nhan "Save".
    echo 4. Cho 1-2 phut, link web khao sat se co dang:
    echo    https://^<ten-tai-khoan^>.github.io/^<ten-repo^>/
    echo.
    echo [LUU Y QUAN TRONG VE GOOGLE SHEETS]:
    echo Hay dam bao ban da dan link Google Apps Script Web App vao file app.js
    echo (dong DEFAULT_GOOGLE_SHEET_WEBHOOK) truoc khi chia se link cho moi nguoi!
    echo ===========================================================================
) else (
    color 0C
    echo.
    echo [LOI] Push len GitHub khong thanh cong!
    echo Hay kiem tra:
    echo - Link repo da dung chua?
    echo - Da dang nhap dung tai khoan GitHub co quyen push vao repo nay chua?
)

echo.
pause
