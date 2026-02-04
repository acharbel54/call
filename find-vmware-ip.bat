@echo off
echo 🔍 Finding VMware Asterisk Server...
echo.

echo 📡 Scanning common VMware network ranges...
echo.

REM Common VMware IP ranges
set ranges=192.168.1 192.168.0 192.168.56 192.168.137 10.0.0

for %%r in (%ranges%) do (
    echo Checking %%r.x network...
    for /L %%i in (1,1,254) do (
        ping -n 1 -w 100 %%r.%%i >nul 2>&1
        if !errorlevel! equ 0 (
            echo ✅ Found active host: %%r.%%i
            REM Test if it's running Asterisk AMI
            telnet %%r.%%i 5038 2>nul | find "Asterisk" >nul
            if !errorlevel! equ 0 (
                echo 🎯 ASTERISK SERVER FOUND: %%r.%%i
                echo.
                echo Update your .env file:
                echo AMI_HOST=%%r.%%i
                echo.
            )
        )
    )
)

echo.
echo 💡 If no Asterisk server found, check:
echo 1. VMware is running
echo 2. Asterisk service is started
echo 3. AMI is enabled on port 5038
echo.
echo 🔧 To manually find your VMware IP:
echo 1. Open VMware
echo 2. Go to VM Settings ^> Network
echo 3. Note the network type (NAT/Bridged)
echo 4. In the VM, run: ip addr show
echo.
pause