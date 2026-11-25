import sys; sys.path.insert(0,'.')
from marks import *
out=sys.argv[1]
a,_=mark_A2(); a,_=fit(a,size=660)
bf,bb=mark_B()
k,ka,(w,h)=mark_C2(); s=640/w; k=transform(k,s,500-w*s/2,500-h*s/2); ka=transform(ka,s,500-w*s/2,500-h*s/2)
def cell(x,inner,bg): return f'<g transform="translate({x},0)"><rect width="1000" height="1000" fill="{bg}"/>{inner}</g>'
G,I,Gd='#0D3B30','#F4EEE2','#B39256'
s=''.join([cell(0,f'<path d="{to_d(a)}" fill="{I}"/>',G),
 cell(1020,f'<path d="{to_d(bf)}" fill="{I}"/><path d="{to_d(bb)}" fill="{Gd}"/>',G),
 cell(2040,f'<path d="{to_d(k)}" fill="{I}"/><path d="{to_d(ka)}" fill="{Gd}"/>',G)])
open(out,'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3040 1000" width="3040" height="1000">{s}</svg>')
