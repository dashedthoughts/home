R=/tmp/claude-0/s/358011932596/scratchpad/rv; cd $R/carbench; k=aliseo
j="[{\"kind\":\"$k\",\"liv\":3,\"m\":\"night\",\"az\":30,\"el\":12,\"d\":2.7,\"at\":[0.5,0.62,-1.8]},{\"kind\":\"$k\",\"liv\":3,\"m\":\"studio\",\"az\":38,\"el\":9,\"d\":6.4},{\"kind\":\"$k\",\"liv\":3,\"m\":\"studio\",\"az\":8,\"el\":7,\"d\":5.6},{\"kind\":\"$k\",\"liv\":3,\"m\":\"studio\",\"az\":70,\"el\":22,\"d\":3.6,\"at\":[0.5,0.62,-1.5]}]"
TRIS=aliseo CW=800 GAME=$R/join/src/src/game timeout 100 nice -n -6 node car.cjs $R/lead/$1.png 2 "$j" 2>&1 | cut -c1-300 | tail -3
