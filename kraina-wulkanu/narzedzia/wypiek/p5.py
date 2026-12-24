import numpy as np
z=np.fromfile('out/n0.f32',np.float32).reshape(4608,4608); GP=[(-24.6,51.5,2500),(-21.5,48.6,2120),(-17.8,45.9,1680),(-14,44.7,1300),(-10.4,44.4,1000),(-6.8,44.0,770),(-3.2,43.7,690)]
for a,b in zip(GP[:-1],GP[1:]):
    for t in np.linspace(0,1,7)[:-1]:
        x=a[0]+(b[0]-a[0])*t;y=a[1]+(b[1]-a[1])*t;i=int((x+27.648)/.012);j=int((y-18.432)/.012); c=z[j-60:j+60,i-3:i+3]; print(f'{x:.1f},{y:.1f} zamierzone {a[2]+(b[2]-a[2])*t:.0f} jest min {c.min():.0f} srodek {z[j,i]:.0f}')
