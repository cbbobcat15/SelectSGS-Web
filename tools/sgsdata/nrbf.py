import struct, sys

class R:
    def __init__(s, b, p=0): s.b=b; s.p=p
    def u8(s): v=s.b[s.p]; s.p+=1; return v
    def i32(s): v=struct.unpack_from('<i',s.b,s.p)[0]; s.p+=4; return v
    def raw(s,fmt,n): v=struct.unpack_from(fmt,s.b,s.p)[0]; s.p+=n; return v
    def lps(s):
        n=0; sh=0
        while True:
            c=s.u8(); n|=(c&0x7f)<<sh; sh+=7
            if not c&0x80: break
        v=s.b[s.p:s.p+n].decode('utf-8','replace'); s.p+=n; return v

PRIM={1:('?',1),2:('B',1),3:None,5:None,6:('d',8),7:('h',2),8:('i',4),9:('q',8),10:('b',1),11:('f',4),12:None,13:('q',8),14:('H',2),15:('I',4),16:('Q',8)}

def read_prim(r,t):
    if t==1: return bool(r.u8())
    if t==2: return r.u8()
    if t==3: v=r.b[r.p:r.p+1].decode(); r.p+=1; return v
    if t==5:  # decimal
        return r.lps()
    if t==6: return r.raw('<d',8)
    if t==7: return r.raw('<h',2)
    if t==8: return r.raw('<i',4)
    if t==9: return r.raw('<q',8)
    if t==10: return r.raw('<b',1)
    if t==11: return r.raw('<f',4)
    if t==12 or t==13: return r.raw('<q',8)
    if t==14: return r.raw('<H',2)
    if t==15: return r.raw('<I',4)
    if t==16: return r.raw('<Q',8)
    if t==18: return r.lps()
    raise ValueError('prim %d'%t)

class Ref:
    def __init__(s,i): s.id=i

class Stream:
    def __init__(s,r):
        s.r=r; s.objs={}; s.classes={}; s.root=None
    def read_type_info(s,types):
        infos=[]
        for t in types:
            if t in (0,7): infos.append(None)
            elif t==1: infos.append(None)
            elif t==2: infos.append(None)
            elif t==3: infos.append(s.r.lps())
            elif t==4: infos.append((s.r.lps(), s.r.i32()))
            elif t==5: infos.append(None)
            elif t==6: infos.append(s.r.u8())
            elif t==7: infos.append(None)
            else: infos.append(None)
        # fix: primitive types carry an extra byte; arrays types none
        return infos
    def read_class_info(s):
        r=s.r; oid=r.i32(); name=r.lps(); n=r.i32(); mems=[r.lps() for _ in range(n)]
        return oid,name,mems
    def read_members(s,mems,types,infos):
        out={}
        for m,t,i in zip(mems,types,infos):
            if t==0: out[m]=read_prim(s.r,i)
            elif t==8: out[m]=read_prim(s.r,18) if False else s.r.lps() if False else read_prim(s.r,i) if False else s.value()
            else: out[m]=s.value()
        return out
    def value(s):
        r=s.r; rt=r.u8()
        return s.record(rt)
    def record(s,rt):
        r=s.r
        if rt==0:
            r.i32();r.i32();r.i32();r.i32(); return None
        if rt==12:
            r.i32(); r.lps(); return s.value()
        if rt==11: return 'END'
        if rt==10: return None
        if rt==13: return ('nulls',r.u8())
        if rt==14: return ('nulls',r.i32())
        if rt==9: return Ref(r.i32())
        if rt==6:
            oid=r.i32(); v=r.lps(); s.objs[oid]=v; return v
        if rt==8:
            t=r.u8(); return read_prim(r,t)
        if rt in (3,4,5,2):
            oid,name,mems=s.read_class_info()
            if rt in (4,5):
                types=[r.u8() for _ in mems]
                infos=[]
                for t in types:
                    if t==0: infos.append(r.u8())
                    elif t==3: infos.append(r.lps())
                    elif t==4: infos.append((r.lps(),r.i32()))
                    elif t==7: infos.append(r.u8())
                    else: infos.append(None)
                if rt==5: r.i32()
            elif rt==3:
                r.i32(); types=infos=None
            else: types=infos=None
            if types is None:
                raise ValueError('class w/o types')
            s.classes[oid]=(name,mems,types,infos)
            return s.read_class_vals(oid,name,mems,types,infos)
        if rt==1:
            oid=r.i32(); mid=r.i32()
            name,mems,types,infos=s.classes[mid]
            return s.read_class_vals(oid,name,mems,types,infos)
        if rt==15:
            oid=r.i32(); n=r.i32(); t=r.u8()
            arr=[read_prim(r,t) for _ in range(n)]
            s.objs[oid]=arr; return arr
        if rt in (16,17):
            oid=r.i32(); n=r.i32()
            arr=s.read_items(n); s.objs[oid]=arr; return arr
        if rt==7:
            oid=r.i32(); at=r.u8(); rank=r.i32(); lens=[r.i32() for _ in range(rank)]
            if at in (3,4,5): r.i32()*0
            et=r.u8()
            if et==0: pt=r.u8()
            elif et==3: r.lps()
            elif et==4: r.lps(); r.i32()
            elif et==7: r.u8()
            total=1
            for l in lens: total*=l
            if et==0: arr=[read_prim(r,pt) for _ in range(total)]
            else: arr=s.read_items(total)
            s.objs[oid]=arr; return arr
        raise ValueError('record type %d at %d'%(rt,r.p))
    def read_items(s,n):
        out=[]
        while len(out)<n:
            v=s.value()
            if isinstance(v,tuple) and v and v[0]=='nulls':
                out.extend([None]*v[1])
            else: out.append(v)
        return out
    def read_class_vals(s,oid,name,mems,types,infos):
        obj={'__class__':name}
        s.objs[oid]=obj
        for m,t,i in zip(mems,types,infos):
            if t==0: obj[m]=read_prim(s.r,i)
            else:
                v=s.value()
                if isinstance(v,tuple) and v and v[0]=='nulls': v=None
                obj[m]=v
        return obj
    def resolve(s,v,depth=0):
        if isinstance(v,Ref): return s.resolve(s.objs[v.id],depth+1)
        if isinstance(v,list): return [s.resolve(x,depth+1) for x in v]
        if isinstance(v,dict): return {k:s.resolve(x,depth+1) for k,x in v.items()}
        return v

def parse_all(b):
    r=R(b); out=[]
    while r.p<len(b):
        st=Stream(r)
        first=r.u8(); assert first==0,(first,r.p)
        st.record(0)
        root=None
        while True:
            rt=r.u8()
            if rt==11: break
            v=st.record(rt)
            if root is None: root=v
        out.append(st.resolve(root))
        # resolve after full stream (forward refs)
        out[-1]=st.resolve(root)
    return out
