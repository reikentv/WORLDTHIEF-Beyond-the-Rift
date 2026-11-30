#!/bin/sh
# usage: mkexe.sh  → exe/WorldThief triche.exe et exe/WorldThief - Beyond the Rift.exe
cd /home/claude/wt && python3 build.py >/dev/null && python3 build.py --clean >/dev/null && cd exe && rm -f *.exe && \
cp ../index.html index.html && GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -ldflags "-H windowsgui -s -w -X main.Variant=triche" -o "WorldThief triche.exe" . && \
cp ../index_clean.html index.html && GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -ldflags "-H windowsgui -s -w" -o "WorldThief - Beyond the Rift.exe" . && \
cp ../index.html index.html && ls -la *.exe
