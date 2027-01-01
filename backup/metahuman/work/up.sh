#!/bin/bash
# starts editor (5850) and browser (9333) again if they are not running
S=/tmp/claude-0/s/561182722596/scratchpad;M=$S/v7/lane/meta;W=$S/v7/research/work;export HOME=$W/home XDG_CONFIG_HOME=$W/xdg HUMANOIT_PROJECTS=$W/projects
curl -s --noproxy '*' -o /dev/null http://127.0.0.1:5850/editor.html || (cd $M/app && HUMANOIT_HOME=$S/v7/epic setsid nohup npx vite --mode petite --port 5850 > $M/vite.log 2>&1 &)
curl -s --noproxy '*' -o /dev/null http://127.0.0.1:9333/json/version || (setsid nohup node $M/keep.mjs > $M/chrome.log 2>&1 &)
sleep 7; curl -s --noproxy '*' -o /dev/null -w 'editor %{http_code}\n' http://127.0.0.1:5850/editor.html; curl -s --noproxy '*' -o /dev/null -w 'browser %{http_code}\n' http://127.0.0.1:9333/json/version
