import sys
sys.path.insert(0,'tools')
from art import *
o=sys.argv[1]
show(one(lina),(600,1000,1080,1450),o+'/hand.png',scale=1.2)
show(one(tea),(0,0,1080,1600),o+'/tea.png',scale=.6)
show(one(bay),(-50,-100,2300,1000),o+'/bay.png',scale=.45)
