@echo off
REM Despliegue en Vercel (la primera vez pedirá crear/vincular el proyecto: nómbralo menu-del-dia-talamanca)
if exist node_modules rmdir /s /q node_modules
call npm install
call vercel --prod
pause
