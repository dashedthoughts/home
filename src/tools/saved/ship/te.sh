R=/tmp/claude-0/s/358011932596/scratchpad/rv; cd $R/carbench; k=tenrai
j="[{\"kind\":\"$k\",\"liv\":3,\"m\":\"studio\",\"az\":38,\"el\":38,\"d\":1.7,\"at\":[0.72,0.66,-1.65]},{\"kind\":\"$k\",\"liv\":3,\"m\":\"night\",\"az\":30,\"el\":14,\"d\":2.7,\"at\":[0.5,0.62,-1.7]},{\"kind\":\"$k\",\"liv\":3,\"m\":\"studio\",\"az\":38,\"el\":9,\"d\":6.4},{\"kind\":\"$k\",\"liv\":3,\"m\":\"studio\",\"az\":8,\"el\":9,\"d\":5.6}]"
TRIS=tenrai CW=800 GAME=$R/join/src/src/game timeout 100 nice -n -6 node car.cjs $R/lead/$1.png 2 "$j" 2>&1 | cut -c1-300 | tail -3
