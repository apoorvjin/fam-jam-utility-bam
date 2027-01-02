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

# ---- calendar files (dates relative to today so they show in the current month)
from datetime import date, timedelta
T = date.today()
def d(n): return (T + timedelta(days=n)).strftime("%Y%m%d")
def ics(events, name):
    return "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//School//EN\r\nX-WR-CALNAME:%s\r\n%sEND:VCALENDAR\r\n" % (name, "".join(events))
WINTER = "BEGIN:VEVENT\r\nUID:winter@school\r\nDTSTART;VALUE=DATE:%s\r\nDTEND;VALUE=DATE:%s\r\nSUMMARY:Winter break\r\nLAST-MODIFIED:20260101T000000Z\r\nEND:VEVENT\r\n" % (d(1), d(4))
def ptm(day, mod): return ("BEGIN:VEVENT\r\nUID:ptm@school\r\nDTSTART;TZID=Europe/London:%sT090000\r\nDTEND;TZID=Europe/London:%sT103000\r\n"
    "SUMMARY:Parent\\, teacher meeting\r\nLOCATION:Room 4\r\nLAST-MODIFIED:%s\r\nBEGIN:VALARM\r\nACTION:DISPLAY\r\nTRIGGER:-PT30M\r\nEND:VALARM\r\nEND:VEVENT\r\n") % (d(day), d(day), mod)
SWIM = "BEGIN:VEVENT\r\nUID:swim@club\r\nDTSTART:%sT170000Z\r\nDTEND:%sT180000Z\r\nRRULE:FREQ=WEEKLY\r\nEXDATE:%sT170000Z\r\nSUMMARY:Swimming\r\nLAST-MODIFIED:20260101T000000Z\r\nEND:VEVENT\r\n" % (d(-13), d(-13), d(8))
SPORTS = "BEGIN:VEVENT\r\nUID:sports@school\r\nDTSTART;VALUE=DATE:%s\r\nSUMMARY:Sports day\r\nLAST-MODIFIED:20260101T000000Z\r\nEND:VEVENT\r\n" % d(9)
SCIENCE = "BEGIN:VEVENT\r\nUID:science@school\r\nDTSTART;VALUE=DATE:%s\r\nSUMMARY:Science fair\r\nEND:VEVENT\r\n" % d(11)
open(FX+"/school.ics", "w", newline="").write(ics([WINTER, ptm(4, "20260101T000000Z"), SWIM, SPORTS], "School"))
open(FX+"/school_v2.ics", "w", newline="").write(ics([WINTER, ptm(5, "20300101T000000Z"), SWIM, SPORTS, SCIENCE], "School"))
PHONE = "BEGIN:VEVENT\r\nUID:phone-1\r\nDTSTART:%sT190000Z\r\nDTEND:%sT200000Z\r\nSUMMARY:Book club (added on phone)\r\nEND:VEVENT\r\n" % (d(7), d(7))
open(FX+"/Family.ics", "w", newline="").write(ics([PHONE], "Family"))

# contacts with birthdays (dropped on the Calendar)
open(FX+"/family.vcf", "w", newline="").write(
    "BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Nani Devi\r\nBDAY:1950-%s\r\nEND:VCARD\r\n"
    "BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Kabir Rao\r\nBDAY:--%s\r\nEND:VCARD\r\n" % (T.strftime("%m-%d"), (T + timedelta(days=3)).strftime("%m%d")))

# A trip for Video Create: photos and clips with real dates, one dark, one near-copy, one from another month; and a song at 110 beats a minute.
TRIP = FX + "/Pictures/Goa"
os.makedirs(TRIP, exist_ok=True)
def scene(w, h, k, sun=0.5, boat=0.3):
    im = Image.new("RGB", (w, h)); dr = ImageDraw.Draw(im); rr = random.Random(k)
    top, low, sea, sand = [((40,60,140),(255,150,90),(30,90,130),(225,190,140)), ((90,170,235),(215,240,255),(20,140,160),(240,215,165)), ((120,60,130),(255,190,130),(60,70,120),(200,160,130)), ((60,140,220),(190,225,250),(40,110,150),(120,170,80))][k % 4]
    hz = int(h * (0.42 + 0.05 * (k % 3))); beach = int(h * 0.78)
    for y in range(hz): u = y / hz; dr.line([(0,y),(w,y)], fill=tuple(int(a + (b - a) * u) for a, b in zip(top, low)))
    r = int(min(w, h) * 0.08); sx, sy = int(w * sun), int(hz * 0.6); dr.ellipse([sx-r,sy-r,sx+r,sy+r], fill=(255,236,170))
    for y in range(hz, beach): dr.line([(0,y),(w,y)], fill=tuple(int(c * (0.8 + 0.35 * (y - hz) / (beach - hz))) for c in sea))
    for _ in range(140): x, y = rr.randint(0, w), rr.randint(hz, beach); dr.line([(x,y),(x+rr.randint(10, w//14),y)], fill=tuple(min(255, c + 70) for c in sea), width=max(1, h//400))
    dr.rectangle([0, beach, w, h], fill=sand)
    for _ in range(500): x, y = rr.randint(0, w), rr.randint(beach, h); dr.ellipse([x,y,x+h//300+1,y+h//300+1], fill=tuple(int(c * rr.uniform(0.75, 1.08)) for c in sand[:2]) + (sand[2],))
    bx, by, b = int(w * boat), int(hz + (beach - hz) * 0.35), int(min(w, h) * 0.1)
    dr.polygon([(bx-b,by),(bx+b,by),(bx+b*0.7,by+b*0.4),(bx-b*0.7,by+b*0.4)], fill=(150,60,40)); dr.polygon([(bx,by-b*1.6),(bx,by-4),(bx+b*0.9,by-4)], fill=(250,250,245))
    if k % 2:
        px0 = int(w * (0.15 + 0.1 * (k % 5))); dr.line([(px0,h),(px0+w*0.04,hz-h*0.1)], fill=(95,65,45), width=int(w*0.014))
        for a in range(-160, 30, 27): dr.line([(px0+w*0.04,hz-h*0.1),(px0+w*0.04+math.cos(math.radians(a))*w*0.13,hz-h*0.1+math.sin(math.radians(a))*w*0.09+h*0.03)], fill=(35,110,60), width=int(w*0.011))
    return im
def stamp(day, hh, mm): return (T - timedelta(days=day)).strftime("%Y:%m:%d") + " %02d:%02d:00" % (hh, mm)
def shot_at(im, name, when): e = Image.Exif(); e.get_ifd(0x8769)[0x9003] = when; im.save(TRIP + "/" + name, quality=88, exif=e)
for k in range(14): shot_at(scene(*((1600,1200) if k % 3 else (1200,1600)), k, sun=0.2 + 0.06 * (k % 10), boat=0.75 - 0.05 * (k % 9)), "IMG_%04d.jpg" % (100 + k), stamp(10 - k // 5, 9 + (k % 5) * 2, 7 * k % 60))
shot_at(scene(1600, 1200, 2, sun=0.32, boat=0.65), "IMG_0120_again.jpg", stamp(10, 13, 15))
shot_at(Image.new("RGB", (1600, 1200), (6, 6, 9)), "IMG_0121_dark.jpg", stamp(10, 20, 0))
shot_at(scene(1600, 1200, 7), "IMG_0300_other.jpg", stamp(60, 12, 0))
# One straight from an iPhone (HEIC); its date comes from the file when there is no camera note.
scene(1600, 1200, 9, sun=0.8, boat=0.2).save(FX + "/h.png")
subprocess.run(["heif-enc", "-q", "70", "-o", TRIP + "/IMG_0200.HEIC", FX + "/h.png"], check=True, stdout=subprocess.DEVNULL)
os.remove(FX + "/h.png"); os.utime(TRIP + "/IMG_0200.HEIC", ((T - timedelta(days=8)).timestamp() + 54000 if hasattr(T, "timestamp") else __import__("time").mktime((T - timedelta(days=8)).timetuple()) + 54000,) * 2)
def ff(*a, **k): subprocess.run(["ffmpeg", "-v", "error", "-y", *a], check=True, **k)
def clip(name, k, when, secs=8, w=960, h=540):
    wide = scene(w * 2, h, k, sun=0.6, boat=0.5)
    raw = b"".join(wide.crop((int(w * 0.8 * f / (secs * 24)), 0, int(w * 0.8 * f / (secs * 24)) + w, h)).tobytes() for f in range(secs * 24))
    ff("-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "%dx%d" % (w, h), "-r", "24", "-i", "-", "-f", "lavfi", "-i", "anoisesrc=a=0.05:d=%d" % secs, "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", "-metadata", "creation_time=" + when, TRIP + "/" + name, input=raw)
for n, k in (("MOV_0001.mov", 1), ("MOV_0002.mp4", 6)): clip(n, k, (T - timedelta(days=9)).strftime("%Y-%m-%d") + "T1%d:30:00Z" % n.count("2"))
BEAT = "mod(t,60/110)"; BAR = "floor(mod(t/(240/110),4))"
ff("-f", "lavfi", "-i", "aevalsrc='0.55*sin(2*PI*(55+60*exp(-40*%s))*t)*exp(-9*%s)+0.25*gt(t,17)*(random(0)-0.5)*exp(-60*mod(t+30/110,60/110))+0.1*(1+gt(t,17))*(sin(2*PI*220*t*(1+0.1225*eq(%s,1)))+sin(2*PI*330*t*(1+0.1225*eq(%s,2))))':s=44100:d=70" % (BEAT, BEAT, BAR, BAR), "-c:a", "libmp3lame", "-b:a", "128k", FX + "/Beach song.mp3")
open(FX+"/goa.ics", "w", newline="").write(ics(["BEGIN:VEVENT\r\nUID:goa@family\r\nDTSTART;VALUE=DATE:%s\r\nDTEND;VALUE=DATE:%s\r\nSUMMARY:Goa trip\r\nEND:VEVENT\r\n" % (d(-10), d(-7))], "Trips"))
