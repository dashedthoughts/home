until grep -aq "LIVE\|STOPPED\|CONFLICT" $1 ; do sleep 3; done; grep -a "exit [1-9]\|LIVE\|STOPPED\|CONFLICT" $1 | tail -4
