from PIL import Image,ImageFilter,ImageEnhance
import numpy as np
def load(n,crop):
    m=Image.open(n).convert('RGB').crop(crop);return m
S=load('shots/sydney2.png',(0,0,2400,1000)); J=load('../comic/j.png',(560,480,1010,860)).resize((1350,1140),Image.LANCZOS)
for n,m in(('syd',S),('mech',J)):
    m.save(f'{n}-5.png')
    q=m.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MedianFilter(3)) if n=='syd' else m.filter(ImageFilter.MedianFilter(9))
    c=ImageEnhance.Brightness(ImageEnhance.Color(q).enhance(1.2)).enhance(1.14); c.save(f'{n}-2.png')
    a=np.asarray(q).astype(float)/255; l=(a*[.3,.59,.11]).sum(-1,keepdims=True)
    b=l+(a-l)*.75; b=np.asarray(Image.fromarray((b*255).clip(0,255).astype('uint8')).filter(ImageFilter.MedianFilter(9))).astype(float)/255*np.array([.92,.84,.80])
    t=.47 if n=='syd' else .27
    k=np.clip((l-t)/.03,0,1); k=np.asarray(Image.fromarray((k[...,0]*255).astype('uint8')).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(.8))).astype(float)[...,None]/255
    k=np.clip((k-.35)/.3,0,1)
    Image.fromarray(((b*k+np.array([.04,.035,.05])*(1-k))*255).clip(0,255).astype('uint8')).save(f'{n}-9.png')
r=np.random.default_rng(3)
def grain(w,h):
    g=r.random((h,w//40+2));g=np.asarray(Image.fromarray((g*255).astype('uint8')).resize((w,h),Image.BICUBIC)).astype(float)/255;return g[...,None]
def bok(name,stops,sun=None,w=1130,h=780):
    y=np.linspace(0,1,h);c=np.stack([np.interp(y,[s[0] for s in stops],[s[1][i] for s in stops]) for i in range(3)],-1)[:,None,:].repeat(w,1)
    if sun:
        X,Y=np.meshgrid(np.arange(w),np.arange(h));d=np.hypot(X-sun[0],Y-sun[1])[...,None];c=np.where(d<sun[2],np.array([200,62,44.]),c)
    c=c*(1-.13*np.clip((grain(w,h)-.45)*2.2,0,1));Image.fromarray(c.clip(0,255).astype('uint8')).save(name)
ind,sand,teal,org=(38,84,120),(243,222,180),(140,196,186),(238,168,112)
bok('p2-5.png',[(0,ind),(.45,teal),(.75,sand),(1,sand)])
bok('p3-5.png',[(0,teal),(.4,sand),(1,org)],(250,560,190))
bok('p5-5.png',[(0,org),(.5,sand),(1,teal)])
bok('p6-5.png',[(0,(28,52,84)),(.6,ind),(1,teal)])
