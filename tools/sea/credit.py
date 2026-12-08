import json,struct,sys,glob,os
CR='Based on "Animals Of The Sea" (https://skfb.ly/owVnq) by The WarVet, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/); turned, recoloured and simplified for Cosmic Academy'
for f in sys.argv[2:]:
    b=open(f,'rb').read();l=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+l]);rest=b[20+l:]
    j['asset']['copyright']=CR;js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((4-len(js)%4)%4)
    out=struct.pack('<III',0x46546C67,2,12+8+len(js)+len(rest))+struct.pack('<II',len(js),0x4E4F534A)+js+rest
    open(os.path.join(sys.argv[1],os.path.basename(f)),'wb').write(out)
