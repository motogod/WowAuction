"""Read generated Lua literal tables as data; never execute addon code."""
import re,json
class LuaTable:
 def __init__(self,s):
  self.ts=re.findall(r'--[^\n]*|"(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?|[A-Za-z_]\w*|[{}\[\]=,;]',s);self.ts=[t for t in self.ts if not t.startswith('--')];self.p=0
 def read(self):
  t=self.ts[self.p];self.p+=1
  if t=='{':
   a=[];o={}
   while self.ts[self.p]!='}':
    if self.ts[self.p] in [',',';']:self.p+=1;continue
    if self.ts[self.p]=='[':
     self.p+=1;k=self.read();assert self.ts[self.p]==']';self.p+=1;assert self.ts[self.p]=='=';self.p+=1;o[k]=self.read()
    elif self.p+1<len(self.ts) and self.ts[self.p+1]=='=':
     k=self.ts[self.p];self.p+=2;o[k]=self.read()
    else:a.append(self.read())
   self.p+=1
   assert not (a and o),'mixed table'
   return o if o else a
  if t.startswith('"'):return json.loads(t)
  if t in ['nil','true','false','_E']:return {'nil':None,'true':True,'false':False,'_E':[]}[t]
  return float(t) if '.' in t else int(t)
