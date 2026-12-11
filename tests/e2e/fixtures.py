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
