from PIL import Image, ImageDraw, ImageFont
import random, math, os, sys, subprocess
FX = sys.argv[1]
os.makedirs(FX, exist_ok=True)
random.seed(1)
W,H=4032,3024
img=Image.new("RGB",(W,H))
px=img.load()
d=ImageDraw.Draw(img)
for y in range(H):
    d.line([(0,y),(W,y)],fill=(int(90+100*y/H),int(140+60*y/H),int(220-80*y/H)))
for i in range(250):
    x,y,r=random.randint(0,W),random.randint(H//2,H),random.randint(40,260)
    d.ellipse([x-r,y-r,x+r,y+r],fill=(random.randint(30,90),random.randint(110,190),random.randint(40,90)))
d.ellipse([3000,300,3500,800],fill=(255,230,120))
# face-ish for passport
d.ellipse([1700,700,2300,1500],fill=(230,190,160))
exif=Image.Exif()
exif[0x010f]="Apple"; exif[0x0110]="iPhone 17"; exif[0x0132]="2026:10:31 17:00:00"
gps={1:'N',2:(18.0,55.0,12.3),3:'E',4:(73.0,49.0,7.1)}
exif[0x8825]=gps
ifd=exif.get_ifd(0x8769); ifd[0x9003]="2026:10:31 17:00:00"
img.save(FX+"/IMG_0001.jpg",quality=92,exif=exif)
# rotated photo (orientation 6)
exif2=Image.Exif(); exif2[0x0112]=6; exif2[0x8825]=gps
img.resize((1200,900)).save(FX+"/IMG_0002_rotated.jpg",quality=90,exif=exif2)
# png with alpha
a=Image.new("RGBA",(800,600),(0,0,0,0)); ad=ImageDraw.Draw(a); ad.rounded_rectangle([50,50,750,550],radius=80,fill=(255,120,90,255)); a.save(FX+"/logo.png")
# signature on paper
s=Image.new("RGB",(900,300),(245,243,238)); sd=ImageDraw.Draw(s)
pts=[(60+i*8, 150+60*math.sin(i/6)) for i in range(100)]
sd.line(pts,fill=(20,30,90),width=7); s.save(FX+"/signature.jpg",quality=90)
img.resize((1600,1200)).save(FX+"/scan_page.png")
# iPhone-style HEIC (needs heif-enc from libheif-examples)
img.resize((1512, 1134)).save(FX+"/heic_src.png")
subprocess.run(["heif-enc", "-q", "60", "-o", FX+"/IMG_0003.HEIC", FX+"/heic_src.png"], check=True, stdout=subprocess.DEVNULL)
os.remove(FX+"/heic_src.png")
