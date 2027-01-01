#!/bin/bash
# my own editor (5860) and browser (9343): the helper's (5850/9333) are not touched. Character data are only read, in place, from v7/epic
S=/tmp/claude-0/s/561182722596/scratchpad;H=$S/v7/lane/hair/mh;W=$H/home;mkdir -p $W/xdg $W/projects;export HOME=$W XDG_CONFIG_HOME=$W/xdg HUMANOIT_PROJECTS=$W/projects
curl -s --noproxy '*' -o /dev/null http://127.0.0.1:5860/editor.html || (cd $H/app && HUMANOIT_HOME=$S/v7/epic setsid nohup npx vite --mode petite --port 5860 > $H/vite.log 2>&1 &)
curl -s --noproxy '*' -o /dev/null http://127.0.0.1:9343/json/version || (setsid nohup node $H/keep.mjs > $H/chrome.log 2>&1 &)
sleep 8; curl -s --noproxy '*' -o /dev/null -w 'editor %{http_code}\n' http://127.0.0.1:5860/editor.html; curl -s --noproxy '*' -o /dev/null -w 'browser %{http_code}\n' http://127.0.0.1:9343/json/version
