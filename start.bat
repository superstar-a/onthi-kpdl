@echo off
title On Thi Khai Pha Du Lieu (IT1.231.3)
cd /d "%~dp0"
echo Dang khoi dong web on thi tai http://localhost:5173 ...
start "" http://localhost:5173
npm run dev
pause
