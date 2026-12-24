R=[(30,38,5,10),(46,49,10,12),(37,39,10,13),(11,14,8,11),(55,58,8,11),(20,23,15,17),(27,30,4,5),(57,59,18,21),(18,20,23,26),(38,39,15,17)]
T5=sorted({(x,y) for a,b,c,d in R for x in range(a,b) for y in range(c,d)})
import math
my=lambda la: (1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*256
if __name__=='__main__':
    need=set()
    for x,y in T5:
        for i in range(x*4-1,x*4+5):
            for j in range(int(my(90-y*5.625+.1)),int(my(90-(y+1)*5.625-.1))+1): need.add(f'tiles/8/{i%256}/{j}.jpeg')
    print('\n'.join(sorted(need)))
