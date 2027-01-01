#!/bin/bash
# go.sh <name> <tag> ['{settings}'] [views] : puts raw/<name> on him and takes the picture(s), in the background; result in <tag>.log
cd /tmp/claude-0/s/561182722596/scratchpad/v7/lane/hair/mh; rm -f $2.log; (setsid nohup bash -c "timeout 300 node put.mjs $1 '${3:-{\}}' | cut -c1-200 > $2.log 2>&1; ./pic.sh $2 ${4:-front} ${W:-14000} >> $2.log 2>&1; echo END >> $2.log" > /dev/null 2>&1 &)
