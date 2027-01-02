# short ways to write the flat drawings the 3d icons are blown up from, on a 100 by 100 sheet
from math import cos, sin, pi, tau, radians
def R(x, y, w, h, r=6):
    r = min(r, w/2, h/2); return f"M{x+r} {y}h{w-2*r}a{r} {r} 0 0 1 {r} {r}v{h-2*r}a{r} {r} 0 0 1 {-r} {r}h{-(w-2*r)}a{r} {r} 0 0 1 {-r} {-r}v{-(h-2*r)}a{r} {r} 0 0 1 {r} {-r}Z"
def C(x, y, r, ry=None): ry = ry or r; return f"M{x-r} {y}a{r} {ry} 0 1 0 {2*r} 0a{r} {ry} 0 1 0 {-2*r} 0Z"
def L(*p): return "M"+"L".join(f"{x} {y}" for x, y in p)
def P(*p): return L(*p)+"Z"
def arc(x, y, r, a, b):
    a, b = radians(a), radians(b); big = int(abs(b-a) > pi); return f"M{x+r*cos(a):.2f} {y+r*sin(a):.2f}A{r} {r} 0 {big} {int(b > a)} {x+r*cos(b):.2f} {y+r*sin(b):.2f}"
def star(x, y, r, k=.46, n=5, turn=0): return "M"+"L".join(f"{x+r*(1 if i % 2 == 0 else k)*sin(i*pi/n+radians(turn)):.2f} {y-r*(1 if i % 2 == 0 else k)*cos(i*pi/n+radians(turn)):.2f}" for i in range(2*n))+"Z"
def gear(x, y, r, n=8, d=.2, w=.5):
    p = []
    for i in range(n):
        for f, k in ((-.5*w-.09, 1-d), (-.5*w+.04, 1), (.5*w-.04, 1), (.5*w+.09, 1-d)):
            a = tau*(i+f)/n; p.append((round(x+r*k*sin(a), 2), round(y-r*k*cos(a), 2)))
    return P(*p)
HEART = "M50 88C20 66 6 50 6 32C6 17 17 8 29 8C38 8 46 13 50 21C54 13 62 8 71 8C83 8 94 17 94 32C94 50 80 66 50 88Z"
def heart(x, y, s):
    import re; n = [float(v) for v in re.findall(r'-?\d+', HEART)]; it = iter(n); k = s/100
    return re.sub(r'(-?\d+) (-?\d+)', lambda m: f"{x+(float(m[1])-50)*k:.2f} {y+(float(m[2])-48)*k:.2f}", HEART)
CHECK = lambda x, y, s: L((x-.5*s, y+.02*s), (x-.14*s, y+.36*s), (x+.5*s, y-.34*s))
