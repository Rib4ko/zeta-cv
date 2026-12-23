// beats were timed first, then held longer: maps a beat to film time
export const M = (t) => t + (t >= 4.1 ? .25 : 0) + (t >= 5.6 ? .3 : 0) + (t >= 7.45 ? .1 : 0) + (t >= 10.9 ? .75 : 0);
